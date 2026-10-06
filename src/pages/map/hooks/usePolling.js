import { useEffect, useState } from 'react';
import { MAP_WEATHER_REFRESH_MS } from '../constants/mapConfig';

/**
 * Gọi fn(signal) ngay rồi lặp lại mỗi intervalMs; hủy request cũ khi đổi deps, khi tắt (enabled = false) hoặc rời trang.
 * Lỗi giữ dữ liệu lần trước kèm error. Trả về { data, error, loading }.
 */
export function usePolling(fn, deps, { intervalMs = MAP_WEATHER_REFRESH_MS, enabled = true } = {}) {
  const [state, setState] = useState({ data: null, error: null, loading: enabled });

  useEffect(() => {
    if (!enabled) {
      setState((s) => (s.loading ? { ...s, loading: false } : s));
      return undefined;
    }
    let controller;
    let active = true;
    const run = () => {
      controller?.abort();
      controller = new AbortController();
      setState((s) => ({ ...s, loading: true }));
      fn(controller.signal)
        .then((data) => active && setState({ data, error: null, loading: false }))
        .catch((error) => {
          if (!active || error?.code === 'ERR_CANCELED') return;
          setState((s) => ({ data: s.data, error, loading: false }));
        });
    };
    run();
    const id = setInterval(run, intervalMs);
    return () => {
      active = false;
      clearInterval(id);
      controller?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, enabled, intervalMs]);

  return state;
}
