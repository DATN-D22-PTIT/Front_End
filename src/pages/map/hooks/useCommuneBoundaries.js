import { useEffect, useRef, useState } from 'react';
import { mapApi } from '@/services/mapApi';

/**
 * Tải lười ranh giới xã/phường theo tỉnh (GET /map/boundaries/provinces/{code}/communes).
 * Tỉnh đã tải được giữ lại (mapApi cũng cache theo phiên); tỉnh lỗi có thể thử lại lần sau.
 *
 * @returns { byProvince: {mãTỉnh: FeatureCollection}, loading: boolean }
 */
export function useCommuneBoundaries(provinceCodes) {
  const [byProvince, setByProvince] = useState({});
  const [loadingCount, setLoadingCount] = useState(0);
  const pending = useRef(new Set());
  const failedAt = useRef(new Map());

  const key = provinceCodes.join(',');
  useEffect(() => {
    provinceCodes.forEach((pc) => {
      if (byProvince[pc] || pending.current.has(pc)) return;
      if (Date.now() - (failedAt.current.get(pc) || 0) < 30_000) return;
      pending.current.add(pc);
      setLoadingCount((n) => n + 1);
      mapApi
        .getCommuneBoundaries(pc)
        .then((fc) => setByProvince((s) => ({ ...s, [pc]: fc })))
        .catch(() => failedAt.current.set(pc, Date.now()))
        .finally(() => {
          pending.current.delete(pc);
          setLoadingCount((n) => n - 1);
        });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { byProvince, loading: loadingCount > 0 };
}
