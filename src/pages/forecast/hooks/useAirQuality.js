import { useCallback, useEffect, useMemo, useState } from 'react';
import { mapApi } from '@/services/mapApi';
import { AIR_QUALITY_HOURS } from '../constants/airQuality';
import { buildAirQuality } from '../utils/airQuality';

/**
 * Chất lượng không khí của tỉnh chứa vị trí đang xem (GET /map/air-quality/{regionCode} của service1).
 * Tải độc lập với dự báo: lỗi / chưa có API thì status = 'error', phần còn lại của trang vẫn hiển thị.
 *
 * @param regionCode mã tỉnh (null -> status 'none')
 * @param reloadKey  đổi -> tải lại (nút thử lại của trang)
 * @returns { status: 'none'|'loading'|'ready'|'error', data, error, retry }
 */
export function useAirQuality(regionCode, reloadKey = 0) {
  const [state, setState] = useState({ status: 'none', data: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!regionCode) {
      setState({ status: 'none', data: null, error: null });
      return undefined;
    }
    let active = true;
    const controller = new AbortController();
    // Đang tải lại cùng tỉnh thì giữ số liệu cũ trên màn hình.
    setState((prev) => ({ status: 'loading', data: prev.data?.regionCode === regionCode ? prev.data : null, error: null }));

    mapApi
      .getAirQuality(regionCode, { hours: AIR_QUALITY_HOURS, signal: controller.signal })
      .then((raw) => {
        if (!active) return;
        const data = buildAirQuality(raw);
        setState({ status: data ? 'ready' : 'error', data, error: null });
      })
      .catch((error) => {
        if (active && error?.code !== 'ERR_CANCELED') setState({ status: 'error', data: null, error });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [regionCode, reloadKey, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return useMemo(() => ({ ...state, retry }), [state, retry]);
}
