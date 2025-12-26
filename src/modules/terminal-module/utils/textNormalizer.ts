const isClient = typeof window !== "undefined";

const MASK_TIMESTAMPS = isClient
  ? new URLSearchParams(window.location.search).get("maskTimestamps") !== "0"
  : true;
const MASK_UI = isClient
  ? new URLSearchParams(window.location.search).get("maskUi") !== "0"
  : true;

export function normalizeRenderedText(text: string): string {
  // Normalize for stable comparisons:
  // - remove CR
  // - mask volatile timestamps
  // - optionally drop volatile UI lines (spinners, status bars, input boxes)
  // - trim trailing whitespace-only lines
  let normalized = text.replace(/\r/g, "");
  if (MASK_TIMESTAMPS) {
    // ISO-like timestamps and time-of-day tokens
    normalized = normalized
      .replace(
        /\b\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?\b/g,
        "<ts>",
      )
      .replace(/\b\d{2}:\d{2}:\d{2}(?:\.\d+)?\b/g, "<ts>");
  }
  let rawLines = normalized.split("\n");
  if (MASK_UI) {
    const brailleSpinner = /[\u2800-\u28FF]/; // common spinner glyph range
    rawLines = rawLines.filter((line) => {
      const trimmed = line.trim();
      if (!trimmed) return true;
      // Drop spinner/progress lines that update frequently
      if (
        brailleSpinner.test(line) &&
        /(esc to cancel|Assessing|Thinking|Processing|Loading|Readiness)/i.test(
          line,
        )
      ) {
        return false;
      }
      // Drop bottom status bar line (cwd/sandbox/auto)
      if (/(no sandbox|see \/docs|auto\s*$)/i.test(line)) return false;
      // Drop boxed prompt/input UI
      if (/^[╭│╰]/.test(trimmed)) return false;
      return true;
    });
  }
  let end = rawLines.length;
  while (end > 0 && rawLines[end - 1].trim() === "") end--;
  return rawLines.slice(0, end).join("\n");
}
