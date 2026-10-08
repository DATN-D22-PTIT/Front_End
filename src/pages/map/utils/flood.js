import L from 'leaflet';
import i18n from '@/locales/i18n';
import { formatMeasure } from '@/utils/format';
import { FLOOD_LEVEL_TONE, FLOOD_LEVELS, FLOOD_MARKER } from '../constants/flood';

/** Lũ sông (GET /map/floods): mức tương đối, lưu lượng, biểu tượng trạm. */

/** Hậu tố lớp màu map-flood-l--<tone> theo mức (mức lạ: normal). */
export const floodTone = (level) => FLOOD_LEVEL_TONE[level] || FLOOD_LEVEL_TONE.NORMAL;

/** Thứ hạng mức (NORMAL 0, HIGH 1, VERY_HIGH 2; lạ / thiếu -1). */
export const floodRank = (level) => FLOOD_LEVELS.indexOf(level);

/** 'Cao (≥ P90)'; mã lạ thì hiện mã. */
export const floodLevelLabel = (level) => (level ? i18n.t(`map:flood.levels.${level}`, { defaultValue: level }) : '');

/** Lưu lượng m³/s: dưới 10 lấy 1 số lẻ, còn lại làm tròn; null -> '-'. */
export const formatDischarge = (v) => formatMeasure(v, v != null && Math.abs(Number(v)) < 10 ? 1 : 0, ' m³/s');

/** Đỉnh dự báo cao hơn mức hôm nay (để vẽ viền cảnh báo quanh biểu tượng trạm). */
export const peakAbove = (station) => floodRank(station?.peak?.level) > floodRank(station?.level);

/** Kích thước biểu tượng trạm theo mức zoom. */
export const floodMarkerSize = (zoom) => (zoom >= FLOOD_MARKER.LARGE_FROM_ZOOM ? FLOOD_MARKER.LARGE_PX : FLOOD_MARKER.SMALL_PX);

// Sóng nước (trạm đo lưu lượng sông).
const WAVE_SVG =
  '<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">' +
  '<path d="M3 9.5 q2.25 -2.5 4.5 0 t4.5 0 t4.5 0 t4.5 0 M3 15.5 q2.25 -2.5 4.5 0 t4.5 0 t4.5 0 t4.5 0" /></svg>';

const iconCache = new Map();

/** Biểu tượng trạm: ô vuông bo góc màu theo mức hôm nay; đỉnh dự báo cao hơn thì có viền màu mức đỉnh. */
export function floodIcon(station, size) {
  const tone = floodTone(station.level);
  const ring = peakAbove(station) ? ` map-flood-pt--peak-${floodTone(station.peak.level)}` : '';
  const key = `${tone}|${ring}|${size}`;
  if (!iconCache.has(key)) {
    iconCache.set(
      key,
      L.divIcon({
        className: 'map-flood-pt-icon',
        html: `<span class="map-flood-pt map-flood-l--${tone}${ring}">${WAVE_SVG}</span>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      }),
    );
  }
  return iconCache.get(key);
}
