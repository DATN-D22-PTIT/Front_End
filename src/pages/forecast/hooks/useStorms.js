import { useCallback, useEffect, useMemo, useState } from 'react';
import { mapApi } from '@/services/mapApi';
import { STORM_DAYS } from '../constants/storm';
import { affectingStorms } from '../utils/storm';

/**
 * Bão / áp thấp nhiệt đới có thể ảnh hưởng tới Việt Nam (GET /map/storms của service1). Tải độc lập: lỗi thì chỉ băng
 * cảnh báo bão báo chưa tải được, phần còn lại của trang vẫn chạy.
 *
 * @returns { status: 'loading'|'ready'|'error', storms: [...], retry }
 */
export function useStorms(reloadKey = 0) {
  const [state, setState] = useState({ status: 'loading', storms: [], error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setState((prev) => ({ ...prev, status: 'loading', error: null }));
    mapApi
      .getStorms(STORM_DAYS, { signal: controller.signal })
      .then((data) => {
        if (active) setState({ status: 'ready', storms: affectingStorms(data), error: null });
      })
      .catch((error) => {
        if (active && error?.code !== 'ERR_CANCELED') setState({ status: 'error', storms: [], error });
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return useMemo(() => ({ ...state, retry }), [state, retry]);
}
