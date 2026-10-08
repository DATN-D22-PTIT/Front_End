import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { mapApi } from '@/services/mapApi';
import { MARINE_REFRESH_MS } from '../constants/mapConfig';
import { usePolling } from './usePolling';

const isLatLon = (p) => p?.id && Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lon));

/**
 * Trạng thái biển hiện tại tại các điểm ngoài khơi / biển (GET /map/marine), chỉ tải khi bật lớp sóng biển; tải lại mỗi
 * MARINE_REFRESH_MS và khi đổi ngôn ngữ (tên điểm biển do backend dịch). points: điểm có tọa độ hợp lệ.
 */
export function useMarinePoints(enabled) {
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language;
  const state = usePolling((signal) => mapApi.getMarinePoints({ signal }), [language], {
    intervalMs: MARINE_REFRESH_MS,
    enabled,
  });
  const points = useMemo(
    () =>
      (Array.isArray(state.data?.points) ? state.data.points : [])
        .filter(isLatLon)
        .map((p) => ({ ...p, lat: Number(p.lat), lon: Number(p.lon) })),
    [state.data],
  );
  const byId = useMemo(() => Object.fromEntries(points.map((p) => [p.id, p])), [points]);
  return { ...state, points, byId, source: state.data?.source || null, generatedAt: state.data?.generatedAt || null };
}
