import { createContext, useCallback, useMemo, useState } from 'react';
import { DEFAULT_PREFS } from '@/constants/preferences';
import { STORAGE_KEYS } from '@/constants/storageKeys';

/**
 * Tùy chọn cá nhân (UC6.4): vị trí mặc định, đơn vị nhiệt độ / tốc độ gió. Luôn lưu ở localStorage của trình duyệt (mặc
 * định: DEFAULT_PREFS của constants/preferences) - là giá trị dùng khi chưa đăng nhập và được giữ lại khi đăng xuất.
 * Đăng nhập thì PreferencesSync (context/PreferencesSync.jsx, đặt bên trong AuthProvider) tải / lưu các giá trị này cùng
 * ngôn ngữ và chế độ giao diện theo tài khoản (GET / PUT /preferences) và áp dụng giá trị của tài khoản qua updatePrefs.
 * Cài đặt thông báo (UC6.5) lưu theo tài khoản qua API (NotificationContext).
 */

function load() {
  try {
    // Bản cũ lưu language (nay do i18n quản lý, useLanguage) và notify / channels (nay là cài đặt thông báo theo tài
    // khoản) trong prefs nên bỏ đi.
    // eslint-disable-next-line no-unused-vars
    const { language, notify, channels, ...saved } = JSON.parse(localStorage.getItem(STORAGE_KEYS.PREFERENCES) || '{}');
    // Vị trí mặc định luôn hợp lệ (Dự báo, giao diện theo mặt trời, thông báo đều dùng): bản lưu hỏng thì về mặc định.
    const defaultRegion = saved.defaultRegion?.code ? saved.defaultRegion : DEFAULT_PREFS.defaultRegion;
    return { ...DEFAULT_PREFS, ...saved, defaultRegion };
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
