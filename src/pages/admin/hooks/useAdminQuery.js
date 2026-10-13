import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Gọi một API đọc của trang Quản trị theo tham số: tải lại khi tham số đổi (so sánh theo giá trị), hủy request cũ,
 * giữ dữ liệu cũ trong lúc tải trang / bộ lọc mới (bảng không nháy trống).
 *
 * @param fetcher  (params, { signal }) => Promise<data>, vd. adminApi.listUsers
 * @param params   object thuần (chuỗi / số / undefined); undefined = gọi không tham số
 * @param enabled  false = chưa gọi (vd. hộp thoại chi tiết đang đóng)
 * @returns { data, error, loading, reload }
 */
export function useAdminQuery(fetcher, params, { enabled = true } = {}) {
  const key = JSON.stringify(params ?? null);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const [state, setState] = useState({ data: null, error: null, loading: enabled });
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!enabled) return undefined;
    const controller = new AbortController();
    setState((s) => ({ ...s, error: null, loading: true }));
    fetcherRef
      .current(JSON.parse(key) ?? undefined, { signal: controller.signal })
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((error) => {
        if (controller.signal.aborted || error?.code === 'ERR_CANCELED') return;
        setState((s) => ({ ...s, error, loading: false }));
      });
    return () => controller.abort();
  }, [key, nonce, enabled]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  return { ...state, reload };
}
