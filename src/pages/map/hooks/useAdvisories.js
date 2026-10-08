import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { mapApi } from '@/services/mapApi';
import { ADVISORY_REFRESH_MS } from '../constants/mapConfig';
import { DEFAULT_ADVISORY_HORIZON_HOURS } from '../constants/advisory';
import { groupByRegion } from '../utils/advisory';
import { usePolling } from './usePolling';

/**
 * Cảnh báo 48 giờ tới của 34 tỉnh (GET /map/advisories), tải lại mỗi ADVISORY_REFRESH_MS và khi đổi ngôn ngữ (title
 * backend dịch theo Accept-Language). Lỗi (mạng, backend chưa có endpoint) giữ dữ liệu lần trước kèm error.
 * items: toàn bộ cảnh báo (trang tự lọc theo bộ lọc của thẻ Cảnh báo); byRegion: { mã tỉnh: nhóm } chưa lọc (Địa điểm
 * của tôi dùng làm dự phòng).
 */
export function useAdvisories() {
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language;
  const [nonce, setNonce] = useState(0);
  const state = usePolling((signal) => mapApi.getAdvisories({ signal }), [language, nonce], { intervalMs: ADVISORY_REFRESH_MS });
  const reload = useCallback(() => setNonce((n) => n + 1), []);

  const items = state.data?.items;
  const byRegion = useMemo(() => Object.fromEntries(groupByRegion(items).map((g) => [g.regionCode, g])), [items]);

  return {
    ...state,
    reload,
    items: Array.isArray(items) ? items : null,
    byRegion,
    issuedAt: state.data?.issuedAt || null,
    horizonHours: state.data?.horizonHours || DEFAULT_ADVISORY_HORIZON_HOURS,
  };
}
