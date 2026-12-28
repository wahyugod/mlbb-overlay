import { useEffect, useState } from 'react';

const STORAGE_KEY = 'mlbb_web_ui_style';

export const UI_STYLES = [
  { id: 'default', label: 'Dark Gaming' },
  { id: 'neubrutalism', label: 'Neubrutalism' },
  { id: 'oled', label: 'Dark OLED' },
  { id: 'swiss', label: 'Swiss 2.0' },
];

const VALID_IDS = new Set(UI_STYLES.map((s) => s.id));

function readInitialStyle() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && VALID_IDS.has(saved)) {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'default';
}

export function useUiStyle() {
  const [uiStyle, setUiStyleState] = useState(readInitialStyle);

  const setUiStyle = (next) => {
    if (!VALID_IDS.has(next)) {
      return;
    }
    setUiStyleState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY && e.newValue && VALID_IDS.has(e.newValue)) {
        setUiStyleState(e.newValue);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return { uiStyle, setUiStyle, styles: UI_STYLES };
}

export default useUiStyle;
