import { useTranslation } from 'react-i18next';
import { mapApi } from '@/services/mapApi';
import { FLOOD_SERIES_DAYS } from '../constants/mapConfig';
import { useCachedResource } from './useCachedResource';

/**
 * Chuỗi lưu lượng FLOOD_SERIES_DAYS ngày của trạm đang mở popup (GET /map/floods/{id}), tải khi mở popup.
 * @param id  mã trạm, null khi không mở popup trạm
 * @returns { data: { station, daily }, loading, error }
 */
export function useFloodSeries(id) {
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language;
  return useCachedResource(id ? `${id}|${language}` : null, () => mapApi.getFloodStation(id, FLOOD_SERIES_DAYS));
}
