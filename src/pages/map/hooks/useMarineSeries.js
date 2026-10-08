import { useTranslation } from 'react-i18next';
import { mapApi } from '@/services/mapApi';
import { MARINE_SERIES_HOURS } from '../constants/mapConfig';
import { useCachedResource } from './useCachedResource';

/**
 * Chuỗi MARINE_SERIES_HOURS giờ + theo ngày của điểm biển đang mở popup (GET /map/marine/{id}), tải khi mở popup.
 * @param id  mã điểm biển, null khi không mở popup điểm biển
 * @returns { data: { point, hourly, daily }, loading, error }
 */
export function useMarineSeries(id) {
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language;
  return useCachedResource(id ? `${id}|${language}` : null, () => mapApi.getMarinePoint(id, MARINE_SERIES_HOURS));
}
