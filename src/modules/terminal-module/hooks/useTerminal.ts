import { useEffect, useRef, useCallback } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import { useDebugLogger } from './useDebugLogger';
import { extractTerminalText } from '../utils/terminalTextExtractor';
import { normalizeRenderedText } from '../utils/textNormalizer';
import type { ClientMessage } from '../types/messages';

/**
 * Debounce utility - delays function execution until after a period of inactivity
 */
function debounce<T extends (...args: any[]) => void>(
  func: T,
  delay: number
): T & { cancel: () => void } {
  let timeoutId: number | undefined;

  const debounced = function (this: any, ...args: Parameters<T>) {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
    timeoutId = window.setTimeout(() => {
      func.apply(this, args);
    }, delay);
  } as T & { cancel: () => void };

  debounced.cancel = () => {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
      timeoutId = undefined;
    }
  };

  return debounced;
}

export interface TerminalHandle {
  write: (data: string) => void;
  terminal: Terminal | null;
  fit?: () => void;
}

export function useTerminal(
  containerRef: React.RefObject<HTMLDivElement>,
  terminalName: string,
  onData: (data: string) => void,
  send?: (message: ClientMessage) => void
): TerminalHandle {
  const terminalRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const { logUI } = useDebugLogger();
  const lastRenderedSnapshot = useRef<string>("");
  const renderTimerRef = useRef<number>(0);
  const onDataRef = useRef(onData);
  const lastDimensionsRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });

  // Keep onDataRef in sync with latest onData callback
  useEffect(() => {
    onDataRef.current = onData;
  }, [onData]);

  // Debounced rendered-text logging per terminal (logs only on change)
  const scheduleRendered = useCallback((term: Terminal, name: string) => {
    if (renderTimerRef.current) return;
    renderTimerRef.current = window.setTimeout(() => {
      renderTimerRef.current = 0;
      const rendered = normalizeRenderedText(extractTerminalText(term));
      if (rendered !== lastRenderedSnapshot.current) {
        lastRenderedSnapshot.current = rendered;
        logUI(name + ".rendered", rendered);
      }
    }, 30);
  }, [logUI]);

  useEffect(() => {
    if (!containerRef.current) return;

    // Terminal configuration
    const term = new Terminal({
      cursorBlink: true,
      fontSize: 14,
      fontFamily: 'Menlo, Monaco, "Courier New", monospace',
      theme: {
        background: '#000000',
        foreground: '#ffffff',
      },
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(containerRef.current);

    terminalRef.current = term;
    fitAddonRef.current = fitAddon;

    // Initialize dimensions tracking with current container size
    const initialRect = containerRef.current.getBoundingClientRect();
    lastDimensionsRef.current = {
      width: Math.floor(initialRect.width),
      height: Math.floor(initialRect.height)
    };

    logUI("terminal.open", { terminal: terminalName });

    // Debounced fit function with dimension validation
    const debouncedFit = debounce(() => {
      try {
        if (containerRef.current && fitAddonRef.current && terminalRef.current) {
          const rect = containerRef.current.getBoundingClientRect();
          const currentWidth = Math.floor(rect.width);
          const currentHeight = Math.floor(rect.height);

          // Skip fit if container has no dimensions (hidden/collapsed)
          if (currentWidth <= 0 || currentHeight <= 0) {
            return;
          }

          // Prevent feedback loop: only fit if dimensions actually changed
          const lastWidth = lastDimensionsRef.current.width;
          const lastHeight = lastDimensionsRef.current.height;

          const widthDelta = Math.abs(currentWidth - lastWidth);
          const heightDelta = Math.abs(currentHeight - lastHeight);

          // Debug logging
          console.log(`[${terminalName}] Resize check:`, {
            current: { width: currentWidth, height: currentHeight },
            last: { width: lastWidth, height: lastHeight },
            delta: { width: widthDelta, height: heightDelta }
          });

          // Allow 2px threshold to prevent tiny fluctuations from causing re-fits
          if (widthDelta < 2 && heightDelta < 2) {
            console.log(`[${terminalName}] Skipping fit - delta too small`);
            return;
          }

          // Update tracked dimensions
          lastDimensionsRef.current = { width: currentWidth, height: currentHeight };
          console.log(`[${terminalName}] Fitting terminal with new dimensions`);

          fitAddonRef.current.fit();

          // Send resize message to server to notify PTY process
          if (send) {
            const cols = terminalRef.current.cols;
            const rows = terminalRef.current.rows;
            send({
              type: "resize",
              sessionId: terminalName,
              cols,
              rows
            });
            logUI("terminal.resize.notify", {
              terminal: terminalName,
              cols,
              rows
            });
          }

          logUI("terminal.resize.fit", {
            terminal: terminalName,
            width: currentWidth,
            height: currentHeight
          });
        }
      } catch (e) {
        console.warn('Failed to fit terminal on resize:', e);
      }
    }, 100);

    // ResizeObserver to automatically fit terminal when container size changes
    // This catches ALL resize sources: window, flex layout, CSS changes, JS manipulation
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        // Only process if target is still our container
        if (entry.target === containerRef.current) {
          debouncedFit();
        }
      }
    });

    resizeObserver.observe(containerRef.current);

    // Log any re-rendered terminal state (covers async writes/spinners)
    term.onRender(() => scheduleRendered(term, terminalName));

    // Handle terminal input (direct typing)
    term.onData((data) => {
      logUI(terminalName + ".onData", data);
      onDataRef.current(data);
    });

    return () => {
      resizeObserver.disconnect();
      debouncedFit.cancel();
      if (renderTimerRef.current) {
        clearTimeout(renderTimerRef.current);
      }
      term.dispose();
    };
  }, [containerRef, terminalName, logUI, scheduleRendered]);

  const write = useCallback((data: string) => {
    if (terminalRef.current) {
      logUI(terminalName + '.write', data);
      terminalRef.current.write(data, () => {
        if (terminalRef.current) {
          scheduleRendered(terminalRef.current, terminalName);
        }
      });
    }
  }, [terminalName, logUI, scheduleRendered]);

  const fit = useCallback(() => {
    if (fitAddonRef.current && terminalRef.current) {
      try {
        fitAddonRef.current.fit();

        // Send resize message to server to notify PTY process
        if (send) {
          const cols = terminalRef.current.cols;
          const rows = terminalRef.current.rows;
          send({
            type: "resize",
            sessionId: terminalName,
            cols,
            rows
          });
        }
      } catch (e) {
        console.warn('Failed to manually fit terminal:', e);
      }
    }
  }, [send, terminalName]);

  return { write, terminal: terminalRef.current, fit };
}
