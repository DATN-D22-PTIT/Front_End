import { createContext, useCallback, useMemo, useState } from 'react';
import { DEFAULT_PREFS } from '@/constants/preferences';
import { STORAGE_KEYS } from '@/constants/storageKeys';

/**
 * Tùy chọn cá nhân (UC6.4, UC6.5). Hiện lưu ở localStorage của trình duyệt (mặc định: DEFAULT_PREFS của
 * constants/preferences); khi backend có bảng user_preferences / notification_settings thì đồng bộ qua API.
 */

function load() {
  try {
    // Bản cũ lưu language trong prefs, nay ngôn ngữ do i18n quản lý (useLanguage) nên bỏ đi.
    // eslint-disable-next-line no-unused-vars
    const { language, ...saved } = JSON.parse(localStorage.getItem(STORAGE_KEYS.PREFERENCES) || '{}');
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
        localStorage.setItem(STORAGE_KEYS.PREFERENCES, JSON.stringify(next));
      } catch {
        // Trình duyệt chặn localStorage: vẫn dùng được trong phiên hiện tại.
      }
      return next;
    });
  }, []);

  const value = useMemo(() => ({ prefs, updatePrefs }), [prefs, updatePrefs]);
  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}
