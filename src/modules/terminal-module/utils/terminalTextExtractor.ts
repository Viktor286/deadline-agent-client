import type { Terminal } from "@xterm/xterm";

// Extract rendered text from an xterm.js Terminal buffer
// Optimally extracts only the current viewport to avoid performance issues
export function extractTerminalText(term: Terminal): string {
  try {
    const buffer = term.buffer.active;
    const lines: string[] = [];
    
    // For interactive apps, we primarily care about the visible area
    // buffer.baseY is the top of the viewport
    // term.rows is the height of the viewport
    const start = buffer.baseY;
    const end = start + term.rows;
    
    for (let i = start; i < end; i++) {
      const line = buffer.getLine(i);
      if (!line) continue;
      // true => trim right-side whitespace
      lines.push(line.translateToString(true));
    }
    return lines.join("\n");
  } catch (_e) {
    return "";
  }
}
