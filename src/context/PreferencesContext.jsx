import { createContext, useCallback, useMemo, useState } from 'react';
import { DEFAULT_LOCATION } from '@/theme/sun';

/**
 * Tùy chọn cá nhân (UC6.4, UC6.5). Hiện lưu ở localStorage của trình duyệt;
 * khi backend có bảng user_preferences / notification_settings thì đồng bộ qua API.
 */
const STORAGE_KEY = 'wf_prefs';

export const DEFAULT_PREFS = {
  defaultRegion: { code: '01', name: DEFAULT_LOCATION.name, lat: DEFAULT_LOCATION.lat, lon: DEFAULT_LOCATION.lon },
  tempUnit: 'C',
  windUnit: 'kmh',
  language: 'vi',
  notify: { severeWeather: true, simulationDone: true, systemUpdate: false },
  channels: { inApp: true, email: true, sms: false },
};

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return {
      ...DEFAULT_PREFS,
      ...saved,
      notify: { ...DEFAULT_PREFS.notify, ...saved.notify },
      channels: { ...DEFAULT_PREFS.channels, ...saved.channels },
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export const PreferencesContext = createContext(null);

export function PreferencesProvider({ children }) {
  const [prefs, setPrefs] = useState(load);

  const updatePrefs = useCallback((patch) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Trình duyệt chặn localStorage: vẫn dùng được trong phiên hiện tại.
      }
      return next;
    });
  }, []);

  const value = useMemo(() => ({ prefs, updatePrefs }), [prefs, updatePrefs]);
  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}
