import { useEffect, useRef, useCallback } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import { useDebugLogger } from './useDebugLogger';
import { extractTerminalText } from '../utils/terminalTextExtractor';
import { normalizeRenderedText } from '../utils/textNormalizer';

export interface TerminalHandle {
  write: (data: string) => void;
  terminal: Terminal | null;
}

export function useTerminal(
  containerRef: React.RefObject<HTMLDivElement>,
  terminalName: string,
  onData: (data: string) => void
): TerminalHandle {
  const terminalRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const { logUI } = useDebugLogger();
  const lastRenderedSnapshot = useRef<string>("");
  const renderTimerRef = useRef<number>(0);
  const onDataRef = useRef(onData);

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
    fitAddon.fit();

    terminalRef.current = term;
    fitAddonRef.current = fitAddon;

    logUI("terminal.open", { terminal: terminalName });

    // Log any re-rendered terminal state (covers async writes/spinners)
    term.onRender(() => scheduleRendered(term, terminalName));

    // Handle terminal input (direct typing)
    term.onData((data) => {
      logUI(terminalName + ".onData", data);
      onDataRef.current(data);
    });

    // Resize terminal on window resize
    const handleResize = () => {
      fitAddon.fit();
      logUI("window.resize");
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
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

  return { write, terminal: terminalRef.current };
}
