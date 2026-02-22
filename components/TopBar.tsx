import { CakeTheme } from "@/lib/types";

type TopBarProps = {
  copied: boolean;
  onCopy: () => void;
  onAddStick: () => void;
  theme: CakeTheme;
  onThemeChange: (theme: CakeTheme) => void;
};

export function TopBar({
  copied,
  onCopy,
  onAddStick,
  theme,
  onThemeChange,
}: TopBarProps) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <strong>Achievement Cake</strong>
      </div>
      <div className="topbar-right">
        <button className="btn btn-secondary" onClick={onAddStick}>
          Add stick
        </button>
        <label className="theme-picker">
          <span className="sr-only">Theme</span>
          <select
            aria-label="Cake theme"
            value={theme}
            onChange={(event) => onThemeChange(event.target.value as CakeTheme)}
          >
            <option value="vanilla">Vanilla</option>
            <option value="choco">Choco</option>
            <option value="matcha">Matcha</option>
          </select>
        </label>
        <button className="btn btn-primary" onClick={onCopy}>
          Copy link
        </button>
      </div>
    </header>
  );
}
