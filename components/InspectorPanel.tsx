import { Stick, StickColor } from "@/lib/types";

const COLORS: StickColor[] = ["rose", "sky", "mint", "lemon", "lav"];

type InspectorPanelProps = {
  stick: Stick | null;
  mobile: boolean;
  onClose: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onUpdate: (patch: Partial<Stick>) => void;
  onCommitText: () => void;
};

export function InspectorPanel({
  stick,
  mobile,
  onClose,
  onDelete,
  onDuplicate,
  onUpdate,
  onCommitText,
}: InspectorPanelProps) {
  if (!stick) return null;

  return (
    <aside className={mobile ? "inspector mobile" : "inspector"}>
      <div className="inspector-header">
        <h2>Stick</h2>
        {mobile ? (
          <button className="btn btn-secondary" onClick={onClose}>
            Done
          </button>
        ) : null}
      </div>

      <label className="field">
        <span>Text</span>
        <textarea
          rows={2}
          maxLength={60}
          value={stick.text}
          onChange={(event) => onUpdate({ text: event.target.value.slice(0, 60) })}
          onBlur={onCommitText}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              onCommitText();
            }
          }}
        />
      </label>

      <div className="field">
        <span>Color</span>
        <div className="color-row">
          {COLORS.map((color) => (
            <button
              key={color}
              type="button"
              className={`color-pill ${color} ${stick.color === color ? "selected" : ""}`}
              onClick={() => onUpdate({ color })}
              aria-label={`Set color ${color}`}
            />
          ))}
        </div>
      </div>

      <label className="field">
        <span>Rotate ({Math.round(stick.rot)}deg)</span>
        <input
          type="range"
          min={-20}
          max={20}
          value={stick.rot}
          onChange={(event) => onUpdate({ rot: Number(event.target.value) })}
        />
      </label>

      <div className="inspector-actions">
        <button className="btn btn-danger" onClick={onDelete}>
          Delete
        </button>
        <button className="btn btn-secondary" onClick={onDuplicate}>
          Duplicate
        </button>
      </div>
    </aside>
  );
}
