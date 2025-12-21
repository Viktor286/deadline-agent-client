// Parse escape sequences in text (e.g., \e, \x1b, \r, \n)
export function parseEscapeSequences(text: string): string {
  return text
    .replace(/\\e/g, "\x1b")           // \e -> ESC
    .replace(/\\x1b/gi, "\x1b")        // \x1b -> ESC
    .replace(/\\r/g, "\r")             // \r -> carriage return
    .replace(/\\n/g, "\n")             // \n -> newline
    .replace(/\\t/g, "\t")             // \t -> tab
    .replace(/\\\\/g, "\\");           // \\ -> \
}
