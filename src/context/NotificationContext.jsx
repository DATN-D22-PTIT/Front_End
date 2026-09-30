import { createContext, useCallback, useMemo, useState } from 'react';
import { INITIAL_NOTIFICATIONS } from '@/mocks/systemData';

/** Hộp thư thông báo (UC6.5) dùng chung cho chuông ở topbar và trang Thông báo. Dữ liệu giả lập. */
export const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const [items, setItems] = useState(INITIAL_NOTIFICATIONS);

  const markRead = useCallback((id) => setItems((xs) => xs.map((n) => (n.id === id ? { ...n, read: true } : n))), []);
  const markAllRead = useCallback(() => setItems((xs) => xs.map((n) => ({ ...n, read: true }))), []);
  const remove = useCallback((id) => setItems((xs) => xs.filter((n) => n.id !== id)), []);

  const value = useMemo(
    () => ({ items, unread: items.filter((n) => !n.read).length, markRead, markAllRead, remove }),
    [items, markRead, markAllRead, remove],
  );
  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}
