import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/useAuth';
import { useNotifications } from '@/hooks/useNotifications';
import { notificationApi } from '@/services/notificationApi';
import { NOTIFICATION_PAGE_SIZE, NOTIFICATION_STATUS } from '@/constants/notifications';
import { normalizeNotification } from '@/utils/notifications';

const INITIAL = {
  items: [],
  total: 0,
  fetched: 0, // số dòng đầu danh sách trên server (theo bộ lọc) đã tải
  gone: new Set(), // id đã rời khỏi bộ lọc trên server kể từ lần tải gần nhất
  loading: true,
  loadingMore: false,
  error: null,
  moreError: null,
  baseArrivals: 0,
};

const isCanceled = (error) => error?.code === 'ERR_CANCELED';
const toItems = (data) => (Array.isArray(data?.items) ? data.items.map(normalizeNotification) : []);
/** total của response; backend không trả thì đoán còn nữa khi trang đầy. */
const totalOf = (data, fetched, pageLength) =>
  Number.isFinite(data?.total) ? data.total : fetched + (pageLength === NOTIFICATION_PAGE_SIZE ? 1 : 0);

/** Vá danh sách khi có thay đổi từ NotificationContext (chuông hoặc chính trang này). */
function applyChange(state, change, unreadOnly) {
  if (change.kind === 'readAll') {
    const items = state.items.map((n) => ({ ...n, isRead: true }));
    // Đang lọc Chưa đọc: mọi thông báo (kể cả chưa tải) đều đã rời bộ lọc, không còn gì để tải thêm.
    return unreadOnly ? { ...state, items, total: state.fetched } : { ...state, items };
  }
  const hit = state.items.find((n) => n.id === change.id);
  if (!hit) return state;
  const gone = new Set(state.gone);
  if (change.kind === 'remove') {
    gone.add(change.id);
    return { ...state, items: state.items.filter((n) => n.id !== change.id), gone };
  }
  if (change.kind === 'read') {
    // Lọc Chưa đọc: vẫn hiện (đã đọc) để danh sách không nhảy, nhưng trên server đã rời bộ lọc.
    if (unreadOnly && !hit.isRead) gone.add(change.id);
    return { ...state, items: state.items.map((n) => (n.id === change.id ? { ...n, isRead: true } : n)), gone };
  }
  return state;
}

/**
 * Danh sách của trang Thông báo theo bộ lọc (status: NOTIFICATION_STATUS, type: mã loại hoặc '' = mọi loại),
 * "Tải thêm" từng NOTIFICATION_PAGE_SIZE. Đánh dấu đọc / xóa / đọc tất cả (từ chuông hoặc trang) đến qua subscribe của
 * NotificationContext và được vá tại chỗ. Trang tiếp theo tính theo vị trí trên server: các thông báo đã rời bộ lọc (gone)
 * làm lùi vị trí để không bỏ sót, thông báo trùng (do có thông báo mới chèn lên đầu) bị loại theo id.
 * title / content do backend dịch nên đổi ngôn ngữ thì tải lại.
 */
export function useNotificationList({ status, type }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language;
  const { arrivals, subscribe, syncUnreadCount } = useNotifications();
  const [state, setState] = useState(INITIAL);
  const [nonce, setNonce] = useState(0);
  const stateRef = useRef(state);
  stateRef.current = state;
  const arrivalsRef = useRef(arrivals);
  arrivalsRef.current = arrivals;
  const moreReq = useRef(null);
  const unreadOnly = status === NOTIFICATION_STATUS.UNREAD;

  useEffect(() => {
    moreReq.current?.abort();
    if (!userId) {
      setState({ ...INITIAL, loading: false });
      return undefined;
    }
    const controller = new AbortController();
    setState((s) => ({ ...INITIAL, baseArrivals: s.baseArrivals }));
    notificationApi
      .list({ status, type, page: 0, size: NOTIFICATION_PAGE_SIZE, signal: controller.signal })
      .then((data) => {
        const items = toItems(data);
        const fetched = data?.items?.length ?? 0;
        setState({ ...INITIAL, items, fetched, total: totalOf(data, fetched, fetched), loading: false, baseArrivals: arrivalsRef.current });
        syncUnreadCount(data?.unreadCount);
      })
      .catch((error) => {
        if (!isCanceled(error)) setState({ ...INITIAL, loading: false, error, baseArrivals: arrivalsRef.current });
      });
    return () => controller.abort();
  }, [userId, status, type, language, nonce, syncUnreadCount]);

  useEffect(() => subscribe((change) => setState((s) => applyChange(s, change, unreadOnly))), [subscribe, unreadOnly]);

  const loadMore = useCallback(() => {
    const s = stateRef.current;
    if (s.loading || s.loadingMore || s.fetched >= s.total) return;
    const page = Math.floor(Math.max(0, s.fetched - s.gone.size) / NOTIFICATION_PAGE_SIZE);
    moreReq.current?.abort();
    const controller = new AbortController();
    moreReq.current = controller;
    setState((cur) => ({ ...cur, loadingMore: true, moreError: null }));
    notificationApi
      .list({ status, type, page, size: NOTIFICATION_PAGE_SIZE, signal: controller.signal })
      .then((data) => {
        const fresh = toItems(data);
        const fetched = page * NOTIFICATION_PAGE_SIZE + fresh.length;
        setState((cur) => {
          const known = new Set(cur.items.map((n) => n.id));
          const extra = fresh.filter((n) => !known.has(n.id) && !cur.gone.has(n.id));
          return {
            ...cur,
            items: [...cur.items, ...extra],
            fetched,
            total: totalOf(data, fetched, fresh.length),
            gone: new Set(),
            loadingMore: false,
          };
        });
        syncUnreadCount(data?.unreadCount);
      })
      .catch((error) => {
        if (!isCanceled(error)) setState((cur) => ({ ...cur, loadingMore: false, moreError: error }));
      });
  }, [status, type, syncUnreadCount]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  return {
    items: state.items,
    loading: state.loading,
    error: state.error,
    loadingMore: state.loadingMore,
    moreError: state.moreError,
    hasMore: !state.loading && !state.error && state.fetched < state.total,
    hasNew: !state.loading && arrivals > state.baseArrivals,
    loadMore,
    reload,
  };
}
