import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { geoApi } from '@/services/geoApi';
import { useAuth } from '@/hooks/useAuth';

const EMPTY = [];

/** Chuẩn hóa response /geo/favorites (thiếu mục thì coi như rỗng). */
const normalize = (data) => ({
  regions: Array.isArray(data?.regions) ? data.regions.filter((r) => r?.regionCode) : [],
  commuteWindows: Array.isArray(data?.commuteWindows) ? data.commuteWindows.filter((w) => w?.start && w?.end) : [],
});

/**
 * Địa điểm của tôi + khung giờ đi làm của người dùng đăng nhập (service1 /geo/favorites, lưu ở user_preferences).
 * Dùng ở trang Bản đồ (bảng Địa điểm của tôi, ngôi sao trong popup tỉnh) và Tài khoản → Tùy chọn (khung giờ đi làm).
 * Khách không gọi API (enabled = false). Mọi thao tác lưu nhận lại response mới của backend (đã khử trùng lặp, kiểm tra
 * mã tỉnh, giới hạn số lượng); lỗi được ném ra cho nơi gọi hiện toast (getErrorMessage).
 *
 * @param refreshMs tải lại định kỳ (thời tiết / cảnh báo của các tỉnh yêu thích); bỏ trống thì chỉ tải khi mở trang
 */
export function useFavorites({ refreshMs } = {}) {
  const { user, initializing } = useAuth();
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language;
  const userId = user?.id ?? null;
  // owner: người dùng của dữ liệu đang giữ (đổi tài khoản thì không hiện dữ liệu cũ)
  const [state, setState] = useState({ owner: null, data: null, error: null, loading: false });
  const [pendingCode, setPendingCode] = useState(null);
  const [savingCommute, setSavingCommute] = useState(false);
  const [nonce, setNonce] = useState(0);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    if (!userId) {
      setState({ owner: null, data: null, error: null, loading: false });
      return undefined;
    }
    let active = true;
    let controller;
    const run = () => {
      controller?.abort();
      controller = new AbortController();
      setState((s) => (s.owner === userId ? { ...s, loading: true } : { owner: userId, data: null, error: null, loading: true }));
      geoApi
        .getFavorites({ signal: controller.signal })
        .then((data) => active && setState({ owner: userId, data: normalize(data), error: null, loading: false }))
        .catch((error) => {
          if (!active || error?.code === 'ERR_CANCELED') return;
          setState((s) => ({ ...s, error, loading: false }));
        });
    };
    run();
    const id = refreshMs ? setInterval(run, refreshMs) : null;
    return () => {
      active = false;
      if (id) clearInterval(id);
      controller?.abort();
    };
  }, [userId, language, refreshMs, nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  const apply = useCallback(
    (data) => {
      // Response rỗng (không như hợp đồng API): tải lại thay vì xóa danh sách đang hiện.
      if (!data) {
        setNonce((n) => n + 1);
        return;
      }
      setState({ owner: userId, data: normalize(data), error: null, loading: false });
    },
    [userId],
  );

  /**
   * Thêm / bỏ một tỉnh. Chưa tải được danh sách hiện tại thì tải trước (không ghi đè mất các địa điểm đã lưu).
   * @returns Promise<boolean> true nếu vừa thêm, false nếu vừa bỏ
   */
  const toggle = useCallback(
    async (code) => {
      if (!userId) throw new Error('Unauthenticated');
      setPendingCode(code);
      try {
        const current = stateRef.current.owner === userId && stateRef.current.data
          ? stateRef.current.data
          : normalize(await geoApi.getFavorites());
        const codes = current.regions.map((r) => r.regionCode);
        const adding = !codes.includes(code);
        apply(await geoApi.saveFavorites(adding ? [...codes, code] : codes.filter((c) => c !== code)));
        return adding;
      } finally {
        setPendingCode(null);
      }
    },
    [userId, apply],
  );

  /** Lưu khung giờ đi làm [{ start, end }] (1–3 khung). */
  const saveCommute = useCallback(
    async (windows) => {
      if (!userId) throw new Error('Unauthenticated');
      setSavingCommute(true);
      try {
        apply(await geoApi.saveCommuteWindows(windows));
      } finally {
        setSavingCommute(false);
      }
    },
    [userId, apply],
  );

  const data = state.owner === userId ? state.data : null;
  const regions = data?.regions || EMPTY;
  const codes = useMemo(() => new Set(regions.map((r) => r.regionCode)), [regions]);

  return {
    enabled: Boolean(userId),
    initializing,
    data,
    regions,
    codes,
    commuteWindows: data?.commuteWindows || EMPTY,
    loading: Boolean(userId) && !data && (state.loading || state.owner !== userId),
    error: state.owner === userId ? state.error : null,
    pendingCode,
    savingCommute,
    reload,
    toggle,
    saveCommute,
  };
}
