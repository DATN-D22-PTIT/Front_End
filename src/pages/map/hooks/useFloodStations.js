import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { mapApi } from '@/services/mapApi';
import { FLOOD_REFRESH_MS } from '../constants/mapConfig';
import { usePolling } from './usePolling';

const isLatLon = (s) => s?.id && Number.isFinite(Number(s.lat)) && Number.isFinite(Number(s.lon));

/**
 * Trạm lưu lượng sông và mức so với khí hậu (GET /map/floods), chỉ tải khi bật lớp lũ sông; tải lại mỗi FLOOD_REFRESH_MS
 * và khi đổi ngôn ngữ (tên trạm / sông backend có thể dịch). stations: trạm có tọa độ hợp lệ.
 */
export function useFloodStations(enabled) {
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language;
  const state = usePolling((signal) => mapApi.getFloodStations({ signal }), [language], {
    intervalMs: FLOOD_REFRESH_MS,
    enabled,
  });
  const stations = useMemo(
    () =>
      (Array.isArray(state.data?.stations) ? state.data.stations : [])
        .filter(isLatLon)
        .map((s) => ({ ...s, lat: Number(s.lat), lon: Number(s.lon) })),
    [state.data],
  );
  const byId = useMemo(() => Object.fromEntries(stations.map((s) => [s.id, s])), [stations]);
  return { ...state, stations, byId, source: state.data?.source || null, generatedAt: state.data?.generatedAt || null };
}
