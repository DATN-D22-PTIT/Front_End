import { useEffect, useRef, useState } from 'react';
import { simulationApi } from '@/services/simulationApi';

/**
 * Kết quả mô phỏng của một giờ (GET /simulation/sessions/{id}/results?time=), giữ trong bộ nhớ theo giờ để phát lại thanh
 * thời gian không phải tải lại (kết quả của phiên đã xong không đổi). Trong lúc tải giờ mới vẫn giữ số liệu giờ trước.
 *
 * @returns { rows, error, loading, ready } - ready: số liệu đang hiển thị đúng là của giờ đang chọn
 */
export function useResultsAt(sessionId, time) {
  const cache = useRef({ sessionId: null, byTime: new Map() });
  const [state, setState] = useState({ rows: [], time: null, error: null, loading: false });

  useEffect(() => {
    if (!sessionId || !time) return undefined;
    if (cache.current.sessionId !== sessionId) cache.current = { sessionId, byTime: new Map() };
    const hit = cache.current.byTime.get(time);
    if (hit) {
      setState({ rows: hit, time, error: null, loading: false });
      return undefined;
    }
    const controller = new AbortController();
    setState((s) => ({ ...s, error: null, loading: true }));
    simulationApi
      .results({ id: sessionId, time }, { signal: controller.signal })
      .then((rows) => {
        const list = Array.isArray(rows) ? rows : [];
        cache.current.byTime.set(time, list);
        setState({ rows: list, time, error: null, loading: false });
      })
      .catch((error) => {
        if (controller.signal.aborted || error?.code === 'ERR_CANCELED') return;
        setState((s) => ({ ...s, error, loading: false }));
      });
    return () => controller.abort();
  }, [sessionId, time]);

  return { rows: state.rows, error: state.error, loading: state.loading, ready: !state.loading && state.time === time };
}
