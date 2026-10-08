import { useEffect, useMemo, useRef, useState } from 'react';
import { DETAIL_CACHE } from '../constants/mapConfig';

const IDLE = { data: null, loading: false, error: null };

/**
 * Tải một tài nguyên theo khóa khi cần (vd. chuỗi 72 giờ của điểm biển đang mở popup) và giữ trong bộ nhớ
 * DETAIL_CACHE.TTL_MS; lỗi thì giữ dữ liệu cũ nếu có và cho phép thử lại sau RETRY_MS (mở lại popup).
 *
 * @param key   khóa (gồm cả ngôn ngữ nếu backend dịch nội dung); null = không cần tải
 * @param load  () => Promise<data> (gọi khi khóa đổi và chưa có dữ liệu còn hạn)
 * @returns { data, loading, error } - giữ nguyên tham chiếu khi không đổi (dùng làm deps của popup đã ghi nhớ)
 */
export function useCachedResource(key, load) {
  const cache = useRef(new Map()); // key -> { at, data, error }
  const pending = useRef(new Set());
  const loadRef = useRef(load);
  loadRef.current = load;
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!key) return;
    const hit = cache.current.get(key);
    if ((hit && Date.now() - hit.at < DETAIL_CACHE.TTL_MS) || pending.current.has(key)) return;
    pending.current.add(key);
    setVersion((v) => v + 1);
    Promise.resolve()
      .then(() => loadRef.current())
      .then((data) => cache.current.set(key, { at: Date.now(), data: data || null, error: null }))
      .catch((error) =>
        cache.current.set(key, {
          at: Date.now() - DETAIL_CACHE.TTL_MS + DETAIL_CACHE.RETRY_MS,
          data: hit?.data ?? null,
          error,
        }),
      )
      .finally(() => {
        pending.current.delete(key);
        setVersion((v) => v + 1);
      });
  }, [key]);

  return useMemo(() => {
    if (!key) return IDLE;
    const hit = cache.current.get(key);
    const data = hit?.data ?? null;
    return { data, loading: !data && pending.current.has(key), error: data ? null : (hit?.error ?? null) };
    // version: cache (ref) vừa đổi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version]);
}
