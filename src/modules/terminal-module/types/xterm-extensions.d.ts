import "@xterm/xterm";

declare module "@xterm/xterm" {
  export interface Terminal {
    /**
     * Clears the texture atlas, forcing a redraw of all characters.
     * Useful when the canvas has been moved or resized and content appears blurry or missing.
     * (Internal API exposed in some versions)
     */
    clearTextureAtlas(): void;

    /**
     * The direct DOM element wrapper for the terminal.
     */
    element?: HTMLElement;
  }
}
