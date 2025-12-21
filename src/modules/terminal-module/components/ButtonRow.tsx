interface ButtonConfig {
  key: string;
  label: string;
  sequence?: string;
}

interface ButtonRowProps {
  buttons: ButtonConfig[];
  type: "send-immediate" | "insert-sequence";
  onSendImmediate?: (escapeSeq: string) => void;
  onInsertSequence?: (sequence: string) => void;
}

export function ButtonRow({
  buttons,
  type,
  onSendImmediate,
  onInsertSequence,
}: ButtonRowProps) {
  return (
    <div className="button-row">
      {buttons.map((btn) => (
        <button
          key={btn.key}
          type="button"
          className={`special-key-btn ${type}`}
          data-key={btn.key}
          onClick={() => {
            if (type === "send-immediate" && onSendImmediate && btn.sequence) {
              onSendImmediate(btn.sequence);
            } else if (
              type === "insert-sequence" &&
              onInsertSequence &&
              btn.sequence
            ) {
              onInsertSequence(btn.sequence);
            }
          }}
        >
          {btn.label}
        </button>
      ))}
    </div>
  );
}
