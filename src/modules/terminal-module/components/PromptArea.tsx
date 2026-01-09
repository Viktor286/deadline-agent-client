import { useCallback, useRef, useState } from "react";
import { useDebugLogger } from "../hooks/useDebugLogger";
import { specialKeys } from "../utils/specialKeys";

interface PromptAreaProps {
  onSend: (text: string, withEnter: boolean) => void;
}

export function PromptArea({ onSend }: PromptAreaProps) {
  const [promptText, setPromptText] = useState(
    "this is a test message, reply 0 or 1 only",
  );
  const [isCollapsed, setIsCollapsed] = useState(true);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { logUI } = useDebugLogger();
  const lastInputLog = useRef<number>(0);

  // Row 1 buttons: Send immediately
  const immediateButtons = [
    { key: "esc", label: "ESC", sequence: specialKeys.esc },
    { key: "up", label: "↑", sequence: specialKeys.up },
    { key: "down", label: "↓", sequence: specialKeys.down },
    { key: "left", label: "←", sequence: specialKeys.left },
    { key: "right", label: "→", sequence: specialKeys.right },
    { key: "enter", label: "Enter", sequence: specialKeys.enter },
  ];

  // Row 2 buttons: Insert into textarea
  const insertButtons = [
    { key: "esc", label: "ESC", sequence: "\\e" },
    { key: "up", label: "↑", sequence: "\\e[A" },
    { key: "down", label: "↓", sequence: "\\e[B" },
    { key: "left", label: "←", sequence: "\\e[D" },
    { key: "right", label: "→", sequence: "\\e[C" },
    { key: "enter", label: "Enter", sequence: "\\r" },
  ];

  const handleSendImmediate = useCallback(
    (escapeSeq: string) => {
      logUI("special.sendImmediate", { escapeSeq });
      onSend(escapeSeq, false);
    },
    [onSend, logUI],
  );

  const handleInsertSequence = useCallback(
    (sequence: string) => {
      if (textareaRef.current) {
        const cursorPos = textareaRef.current.selectionStart;
        const textBefore = promptText.substring(0, cursorPos);
        const textAfter = promptText.substring(
          textareaRef.current.selectionEnd,
        );
        const newText = textBefore + sequence + textAfter;
        setPromptText(newText);

        // Set cursor position after inserted sequence
        setTimeout(() => {
          if (textareaRef.current) {
            const newCursorPos = cursorPos + sequence.length;
            textareaRef.current.selectionStart = newCursorPos;
            textareaRef.current.selectionEnd = newCursorPos;
            textareaRef.current.focus();
          }
        }, 0);

        logUI("special.insertSequence", { sequence, cursorPos });
      }
    },
    [promptText, logUI],
  );

  const handleSendClick = useCallback(() => {
    if (!promptText) return;
    logUI("prompt.send", { raw: promptText });
    onSend(promptText, false);
    setPromptText("");
    textareaRef.current?.focus();
    logUI("prompt.clear");
  }, [promptText, onSend, logUI]);

  const handleSendEnterClick = useCallback(() => {
    if (!promptText) return;
    logUI("prompt.sendEnter", { raw: promptText });
    onSend(promptText, true);
    setPromptText("");
    textareaRef.current?.focus();
    logUI("prompt.clear");
  }, [promptText, onSend, logUI]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        logUI("prompt.keydown.sendEnter");
        handleSendEnterClick();
      }
    },
    [handleSendEnterClick, logUI],
  );

  const handleInput = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setPromptText(e.target.value);
      const now = Date.now();
      if (now - lastInputLog.current > 250) {
        lastInputLog.current = now;
        logUI("prompt.input", { length: e.target.value.length });
      }
    },
    [logUI],
  );

  return (
    <div id="prompt-area">
      <button
        type="button"
        className="section-header"
        onClick={() => setIsCollapsed(!isCollapsed)}
      >
        <h4>Send to CLI input {isCollapsed ? "▶" : "▼"}</h4>
      </button>

      {!isCollapsed && (
        <>
          {/* Combined Row: Send Immediately + Insert sequences */}
          <div className="button-row">
            {immediateButtons.map((btn) => (
              <button
                key={`immediate-${btn.key}`}
                type="button"
                className="special-key-btn send-immediate"
                onClick={() => handleSendImmediate(btn.sequence)}
              >
                {btn.label}
              </button>
            ))}
            {insertButtons.map((btn) => (
              <button
                key={`insert-${btn.key}`}
                type="button"
                className="special-key-btn insert-sequence"
                onClick={() => handleInsertSequence(btn.sequence)}
              >
                {btn.label}
              </button>
            ))}
            <button
              type="button"
              id="send-btn"
              className="action-btn"
              onClick={handleSendClick}
            >
              Send
            </button>
            <button
              type="button"
              id="send-enter-btn"
              className="action-btn send-immediate"
              onClick={handleSendEnterClick}
            >
              Send+Enter
            </button>
          </div>

          <textarea
            id="prompt-input"
            ref={textareaRef}
            value={promptText}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            placeholder={`Prepare your prompt here...\n(Cmd/Ctrl+Enter to Send+Enter)\nEscape sequences supported: \\e or \\x1b for ESC, \\e[A for ↑, \\e[B for ↓, \\r for Enter`}
            autoComplete="off"
          />
        </>
      )}
    </div>
  );
}
