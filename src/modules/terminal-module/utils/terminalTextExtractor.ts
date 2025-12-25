import type { Terminal } from "@xterm/xterm";

// Extract rendered text from an xterm.js Terminal buffer
export function extractTerminalText(term: Terminal): string {
  try {
    const buffer = term.buffer.active;
    const lines: string[] = [];
    const count = buffer.length;
    for (let i = 0; i < count; i++) {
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
