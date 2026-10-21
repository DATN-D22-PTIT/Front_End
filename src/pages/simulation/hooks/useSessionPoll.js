import { useCallback, useEffect, useRef, useState } from 'react';
import { simulationApi } from '@/services/simulationApi';
import { ACTIVE_SESSION_STATUSES, SIM_POLL } from '@/constants/simulation';

/**
 * Trạng thái một phiên mô phỏng: tải GET /simulation/sessions/{id} rồi hỏi lại mỗi SIM_POLL.SESSION_MS khi phiên còn
 * QUEUED / RUNNING; phiên vừa kết thúc (COMPLETED / FAILED) trong lúc đang theo dõi thì gọi onFinish(session) một lần và
 * dừng. Lỗi (vd. 404 phiên đã bị xóa) dừng hỏi; reload() tải lại.
 *
 * @returns { session, error, loading, reload, patchSession }
 */
export function useSessionPoll(id, { onFinish } = {}) {
  const [state, setState] = useState({ session: null, error: null, loading: Boolean(id) });
  const [nonce, setNonce] = useState(0);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    if (!id) {
      setState({ session: null, error: null, loading: false });
      return undefined;
    }
    let active = true;
    let timer;
    let controller;
    let watching = false;
    const tick = () => {
      controller = new AbortController();
      simulationApi
        .getSession(id, { signal: controller.signal })
        .then((session) => {
          if (!active) return;
          setState({ session, error: null, loading: false });
          if (ACTIVE_SESSION_STATUSES.includes(session?.status)) {
            watching = true;
            timer = window.setTimeout(tick, SIM_POLL.SESSION_MS);
          } else if (watching) {
            onFinishRef.current?.(session);
          }
        })
        .catch((error) => {
          if (!active || error?.code === 'ERR_CANCELED') return;
          setState((s) => ({ ...s, error, loading: false }));
        });
    };
    setState((s) => ({ ...s, error: null, loading: true }));
    tick();
    return () => {
      active = false;
      window.clearTimeout(timer);
      controller?.abort();
    };
  }, [id, nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  const patchSession = useCallback((patch) => setState((s) => ({ ...s, session: s.session ? { ...s.session, ...patch } : s.session })), []);
  return { ...state, reload, patchSession };
}
