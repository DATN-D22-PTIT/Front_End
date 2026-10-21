import { useCallback, useEffect, useRef, useState } from 'react';
import { simulationApi } from '@/services/simulationApi';

/**
 * Chạy được mô phỏng với model đã chọn không (GET /simulation/availability; modelVersionId trống = model đang triển khai).
 * Tự kiểm tra khi đổi model; check() kiểm tra lại và trả kết quả mới (null nếu lỗi) để nơi gọi quyết định chạy hay không.
 *
 * @returns { data, error, loading, check }
 */
export function useAvailability(modelVersionId, { enabled = true } = {}) {
  const [state, setState] = useState({ data: null, error: null, loading: enabled });
  const seq = useRef(0);

  const check = useCallback(async () => {
    const mine = (seq.current += 1);
    setState((s) => ({ ...s, loading: true }));
    try {
      const data = await simulationApi.availability({ modelVersionId });
      if (mine === seq.current) setState({ data, error: null, loading: false });
      return data;
    } catch (error) {
      if (mine === seq.current) setState({ data: null, error, loading: false });
      return null;
    }
  }, [modelVersionId]);

  useEffect(() => {
    if (enabled) check();
  }, [check, enabled]);

  return { ...state, check };
}
