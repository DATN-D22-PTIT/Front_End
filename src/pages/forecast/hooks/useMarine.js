import { useCallback, useEffect, useMemo, useState } from 'react';
import { mapApi } from '@/services/mapApi';
import { buildMarine } from '../utils/marine';

/**
 * Số liệu biển của tỉnh ven biển chứa vị trí đang xem (GET /map/marine/nearest?province= của service1).
 * Tải độc lập với dự báo: lỗi thì chỉ thẻ Biển báo lỗi, phần còn lại của trang vẫn chạy.
 *
 * @param provinceCode mã tỉnh (null -> 'none')
 * @param reloadKey    đổi -> tải lại (nút thử lại của trang)
 * @returns { status: 'none'|'loading'|'ready'|'inland'|'error', data, error, retry } - 'inland': tỉnh không giáp biển
 *          (API trả null) hoặc backend chưa có điểm biển cho tỉnh (404) -> ẩn thẻ
 */
export function useMarine(provinceCode, reloadKey = 0) {
  const [state, setState] = useState({ status: 'none', data: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!provinceCode) {
      setState({ status: 'none', data: null, error: null });
      return undefined;
    }
    let active = true;
    const controller = new AbortController();
    setState((prev) => ({ status: 'loading', data: prev.data?.point?.provinceCode === provinceCode ? prev.data : null, error: null }));

    mapApi
      .getMarineNearest(provinceCode, { signal: controller.signal })
      .then((raw) => {
        if (!active) return;
        const data = buildMarine(raw);
        setState({ status: data ? 'ready' : 'inland', data, error: null });
      })
      .catch((error) => {
        if (!active || error?.code === 'ERR_CANCELED') return;
        const status = error?.response?.status === 404 ? 'inland' : 'error';
        setState({ status, data: null, error });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [provinceCode, reloadKey, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return useMemo(() => ({ ...state, retry }), [state, retry]);
}
