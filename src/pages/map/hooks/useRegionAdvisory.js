import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { mapApi } from '@/services/mapApi';
import { REGION_ADVISORY_CACHE } from '../constants/mapConfig';

const IDLE = { data: null, loading: false, error: null };

const windowsParam = (windows) =>
  Array.isArray(windows) ? windows.map((w) => `${w.start}-${w.end}`).join(',') : windows || '';

/**
 * Cảnh báo + khả năng mưa giờ đi làm của tỉnh đang mở popup (GET /map/advisories/{code}), tải khi popup mở.
 * Cache theo (tỉnh, khung giờ, ngôn ngữ) trong REGION_ADVISORY_CACHE.TTL_MS; lỗi thì giữ dữ liệu cũ nếu có và cho
 * phép thử lại sau RETRY_MS (mở lại popup).
 *
 * @param code     mã tỉnh, null khi không mở popup tỉnh
 * @param commute  khung giờ của người dùng [{ start, end }]; rỗng thì backend dùng khung mặc định
 * @returns { data, loading, error } - giữ nguyên tham chiếu khi không đổi (dùng làm deps của popup đã ghi nhớ)
 */
export function useRegionAdvisory(code, commute) {
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language;
  const cache = useRef(new Map()); // key -> { at, data, error }
  const pending = useRef(new Set());
  const [version, setVersion] = useState(0);
  const param = windowsParam(commute);
  const key = code ? `${code}|${param}|${language}` : null;

  useEffect(() => {
    if (!key) return;
    const hit = cache.current.get(key);
    if ((hit && Date.now() - hit.at < REGION_ADVISORY_CACHE.TTL_MS) || pending.current.has(key)) return;
    pending.current.add(key);
    setVersion((v) => v + 1);
    mapApi
      .getRegionAdvisory(code, param || undefined)
      .then((data) => cache.current.set(key, { at: Date.now(), data: data || null, error: null }))
      .catch((error) =>
        cache.current.set(key, {
          at: Date.now() - REGION_ADVISORY_CACHE.TTL_MS + REGION_ADVISORY_CACHE.RETRY_MS,
          data: hit?.data ?? null,
          error,
        }),
      )
      .finally(() => {
        pending.current.delete(key);
        setVersion((v) => v + 1);
      });
    // code, param nằm trong key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return useMemo(() => {
    if (!key) return IDLE;
    const hit = cache.current.get(key);
    const data = hit?.data ?? null;
    return { data, loading: !data && pending.current.has(key), error: data ? null : hit?.error ?? null };
    // version: cache (ref) vừa đổi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version]);
}
