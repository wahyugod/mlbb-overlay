import { Palette } from 'lucide-react';
import { UI_STYLES } from '../hooks/useUiStyle';

export function UiStyleSwitcher({ value, onChange }) {
  return (
    <div className="ui-style-switcher inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg">
      <Palette className="w-3.5 h-3.5 shrink-0 ui-accent-icon" />
      <select
        aria-label="Web UI Style"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="ui-style-select bg-transparent text-xs font-semibold focus:outline-none cursor-pointer pr-1"
      >
        {UI_STYLES.map((style) => (
          <option key={style.id} value={style.id}>
            {style.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export default UiStyleSwitcher;
