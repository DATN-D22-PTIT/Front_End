import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/useAuth';
import { usePreferences } from '@/hooks/usePreferences';
import { useToast } from '@/hooks/useToast';
import { notificationApi } from '@/services/notificationApi';
import { NOTIFICATION_BELL_LIMIT, NOTIFICATION_POLL_MS, NOTIFICATION_STATUS } from '@/constants/notifications';
import { normalizeNotification, normalizeSettings, settingsBody } from '@/utils/notifications';

/**
 * Thông báo của người dùng đăng nhập (UC6.5), dùng chung cho chuông ở topbar, trang Thông báo và Tài khoản → Tùy chọn.
 * - Khách: không gọi API (enabled = false).
 * - Đăng nhập: đếm chưa đọc mỗi NOTIFICATION_POLL_MS (dừng khi tab ẩn, đếm lại ngay khi hiện lại); cài đặt tải ngay sau
 *   khi đăng nhập; danh sách của chuông (loadRecent) chỉ tải khi mở chuông.
 * - Đánh dấu đọc / xóa / đánh dấu tất cả đi qua đây để số chưa đọc, bảng của chuông và danh sách của trang Thông báo
 *   (đăng ký bằng subscribe) cùng cập nhật.
 * - defaultRegionCode của cài đặt = vị trí mặc định của trình duyệt (PreferencesContext): gửi kèm khi lưu cài đặt ở
 *   Tài khoản → Tùy chọn; server chưa có (null) thì gửi một lần sau khi tải; đổi vị trí mặc định khi đang đăng nhập thì
 *   cập nhật ngay. Công tắc bật / tắt nhanh giữ nguyên giá trị của server (có thể do trình duyệt khác đặt).
 */
export const NotificationContext = createContext(null);

const EMPTY_RECENT = { items: [], loading: false, error: null, loaded: false };
const EMPTY_SETTINGS = { data: null, loading: false, error: null };
const isCanceled = (error) => error?.code === 'ERR_CANCELED';

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const { prefs } = usePreferences();
  const toast = useToast();
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language;
  const userId = user?.id ?? null;
  const browserRegion = prefs.defaultRegion?.code || null;

  const [unreadCount, setUnreadCount] = useState(0);
  // Tăng mỗi khi lần đếm định kỳ thấy số chưa đọc tăng (có thông báo mới): trang Thông báo hiện nút tải lại.
  const [arrivals, setArrivals] = useState(0);
  const [recent, setRecent] = useState(EMPTY_RECENT);
  const [settings, setSettings] = useState(EMPTY_SETTINGS);
  const [savingSettings, setSavingSettings] = useState(false);

  const userRef = useRef(userId);
  userRef.current = userId;
  const countRef = useRef(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const recentReq = useRef(null);
  const settingsReq = useRef(null);
  const listeners = useRef(new Set());
  const browserRegionRef = useRef(browserRegion);
  browserRegionRef.current = browserRegion;
  const prevBrowserRegion = useRef(browserRegion);
  const regionSyncedFor = useRef(null); // tài khoản đã được gửi vị trí mặc định lần đầu trong phiên này

  // Đổi tài khoản / đăng xuất: bỏ dữ liệu của người trước.
  useEffect(() => {
    countRef.current = null;
    setUnreadCount(0);
    setRecent(EMPTY_RECENT);
    setSettings(EMPTY_SETTINGS);
    return () => {
      recentReq.current?.abort();
      settingsReq.current?.abort();
    };
  }, [userId]);

  /** Số chưa đọc từ backend; fromPoll: lần đếm định kỳ, tăng so với lần trước nghĩa là có thông báo mới. */
  const applyCount = useCallback((value, fromPoll = false) => {
    if (typeof value !== 'number' || value < 0) return;
    if (fromPoll && countRef.current != null && value > countRef.current) setArrivals((a) => a + 1);
    countRef.current = value;
    setUnreadCount(value);
  }, []);

  const adjustCount = useCallback((delta) => {
    const next = Math.max(0, (countRef.current ?? 0) + delta);
    countRef.current = next;
    setUnreadCount(next);
  }, []);

  const emit = useCallback((change) => listeners.current.forEach((fn) => fn(change)), []);

  /** Đăng ký nhận thay đổi { kind: 'read' | 'readAll' | 'remove', id? }; trả về hàm hủy đăng ký. */
  const subscribe = useCallback((fn) => {
    listeners.current.add(fn);
    return () => listeners.current.delete(fn);
  }, []);

  useEffect(() => {
    if (!userId) return undefined;
    let timer = null;
    let controller = null;
    const tick = () => {
      controller?.abort();
      controller = new AbortController();
      notificationApi
        .unreadCount({ signal: controller.signal })
        .then((data) => userRef.current === userId && applyCount(data?.unreadCount, true))
        .catch(() => {
          // Giữ số cũ: lỗi mạng tạm thời không làm phiền người dùng, lần đếm sau thử lại.
        });
    };
    const start = () => {
      if (!timer) timer = setInterval(tick, NOTIFICATION_POLL_MS);
    };
    const stop = () => {
      clearInterval(timer);
      timer = null;
    };
    const onVisibility = () => {
      if (document.hidden) {
        stop();
      } else {
        tick();
        start();
      }
    };
    if (!document.hidden) {
      tick();
      start();
    }
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stop();
      controller?.abort();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [userId, applyCount]);

  /** Tải NOTIFICATION_BELL_LIMIT thông báo mới nhất cho chuông (gọi khi mở chuông); giữ danh sách cũ trong lúc tải. */
  const loadRecent = useCallback(() => {
    if (!userId) return;
    recentReq.current?.abort();
    const controller = new AbortController();
    recentReq.current = controller;
    setRecent((r) => ({ ...r, loading: true, error: null }));
    notificationApi
      .list({ status: NOTIFICATION_STATUS.ALL, page: 0, size: NOTIFICATION_BELL_LIMIT, signal: controller.signal })
      .then((data) => {
        if (userRef.current !== userId) return;
        const items = Array.isArray(data?.items) ? data.items.map(normalizeNotification) : [];
        setRecent({ items, loading: false, error: null, loaded: true });
        applyCount(data?.unreadCount);
      })
      .catch((error) => {
        if (!isCanceled(error)) setRecent((r) => ({ ...r, loading: false, error }));
      });
  }, [userId, applyCount]);

  // title / content do backend dịch: đổi ngôn ngữ thì danh sách đã tải của chuông được tải lại ở lần mở sau.
  useEffect(() => {
    setRecent((r) => (r.loaded ? { ...r, loaded: false } : r));
  }, [language]);

  /** Đánh dấu một thông báo đã đọc (bỏ qua nếu đã đọc). Lỗi được ném ra cho nơi gọi. */
  const markRead = useCallback(
    async (notification) => {
      if (!notification || notification.isRead) return;
      await notificationApi.markRead(notification.id);
      setRecent((r) => ({ ...r, items: r.items.map((n) => (n.id === notification.id ? { ...n, isRead: true } : n)) }));
      adjustCount(-1);
      emit({ kind: 'read', id: notification.id });
    },
    [adjustCount, emit],
  );

  const markAllRead = useCallback(async () => {
    const result = await notificationApi.markAllRead();
    setRecent((r) => ({ ...r, items: r.items.map((n) => ({ ...n, isRead: true })) }));
    applyCount(0);
    emit({ kind: 'readAll' });
    return result;
  }, [applyCount, emit]);

  /** Ẩn thông báo khỏi danh sách của người dùng. */
  const remove = useCallback(
    async (notification) => {
      await notificationApi.remove(notification.id);
      setRecent((r) => ({ ...r, items: r.items.filter((n) => n.id !== notification.id) }));
      if (!notification.isRead) adjustCount(-1);
      emit({ kind: 'remove', id: notification.id });
    },
    [adjustCount, emit],
  );

  /** Tải cài đặt (một lần mỗi phiên; force: tải lại). */
  const loadSettings = useCallback(
    ({ force = false } = {}) => {
      if (!userId) return;
      const current = settingsRef.current;
      if (!force && (current.data || current.loading)) return;
      settingsReq.current?.abort();
      const controller = new AbortController();
      settingsReq.current = controller;
      setSettings((s) => ({ ...s, loading: true, error: null }));
      notificationApi
        .getSettings({ signal: controller.signal })
        .then((data) => userRef.current === userId && setSettings({ data: normalizeSettings(data), loading: false, error: null }))
        .catch((error) => {
          if (!isCanceled(error)) setSettings((s) => ({ ...s, loading: false, error }));
        });
    },
    [userId],
  );

  /** PUT toàn bộ cài đặt (đúng các trường của hợp đồng API), trả về cài đặt đã lưu. Lỗi được ném ra cho nơi gọi. */
  const putSettings = useCallback(
    async (next) => {
      setSavingSettings(true);
      try {
        const body = settingsBody(next);
        const data = normalizeSettings((await notificationApi.saveSettings(body)) ?? body);
        if (userRef.current === userId) setSettings({ data, loading: false, error: null });
        return data;
      } finally {
        setSavingSettings(false);
      }
    },
    [userId],
  );

  /** Lưu cài đặt từ Tài khoản → Tùy chọn, kèm vị trí mặc định của trình duyệt (defaultRegionCode). */
  const saveSettings = useCallback(
    (next) =>
      putSettings({
        ...next,
        defaultRegionCode: browserRegionRef.current ?? next.defaultRegionCode ?? settingsRef.current.data?.defaultRegionCode ?? null,
      }),
    [putSettings],
  );

  /** Bật / tắt nhận thông báo (công tắc nhanh ở chuông / trang Thông báo), giữ nguyên các cài đặt khác. */
  const setNotificationsEnabled = useCallback(
    async (enabled) => {
      const current = settingsRef.current.data ?? normalizeSettings(await notificationApi.getSettings());
      return putSettings({ ...current, enabled, defaultRegionCode: current.defaultRegionCode ?? browserRegionRef.current });
    },
    [putSettings],
  );

  // Tải cài đặt ngay khi đăng nhập: icon chuông theo trạng thái bật / tắt, đồng bộ vị trí mặc định bên dưới.
  useEffect(() => {
    if (userId) loadSettings();
  }, [userId, loadSettings]);

  // Server chưa có vị trí mặc định (null) mà trình duyệt có: gửi một lần mỗi phiên (lỗi thì thử lại ở lần tải sau).
  useEffect(() => {
    const data = settings.data;
    if (!userId || !data || data.defaultRegionCode || !browserRegion || regionSyncedFor.current === userId) return;
    regionSyncedFor.current = userId;
    putSettings({ ...data, defaultRegionCode: browserRegion }).catch(() => {
      regionSyncedFor.current = null;
    });
  }, [userId, settings.data, browserRegion, putSettings]);

  // Người dùng đổi vị trí mặc định (Tài khoản → Tùy chọn, trang Dự báo) khi đang đăng nhập: cập nhật defaultRegionCode,
  // giữ nguyên các cài đặt khác.
  useEffect(() => {
    if (prevBrowserRegion.current === browserRegion) return;
    prevBrowserRegion.current = browserRegion;
    if (!userId || !browserRegion) return;
    (async () => {
      try {
        const current = settingsRef.current.data ?? normalizeSettings(await notificationApi.getSettings());
        if (current.defaultRegionCode !== browserRegion) await putSettings({ ...current, defaultRegionCode: browserRegion });
      } catch {
        toast.warn(t('notifications:errors.defaultRegionSync'));
      }
    })();
  }, [browserRegion, userId, putSettings, toast, t]);

  const value = useMemo(
    () => ({
      enabled: Boolean(userId),
      unreadCount,
      arrivals,
      recent,
      loadRecent,
      markRead,
      markAllRead,
      remove,
      subscribe,
      syncUnreadCount: applyCount,
      settings,
      savingSettings,
      loadSettings,
      saveSettings,
      setNotificationsEnabled,
    }),
    [
      userId,
      unreadCount,
      arrivals,
      recent,
      loadRecent,
      markRead,
      markAllRead,
      remove,
      subscribe,
      applyCount,
      settings,
      savingSettings,
      loadSettings,
      saveSettings,
      setNotificationsEnabled,
    ],
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}
