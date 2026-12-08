import L from 'leaflet';
import i18n from '@/locales/i18n';
import { colorFor } from '@/constants/mapLayers';
import { formatMeasure, formatNumber } from '@/utils/format';
import { MARINE_MARKER, SEA_STATE_TONE, WAVE_SCALE } from '../constants/marine';

/** Sóng biển (GET /map/marine): màu theo độ cao sóng, tên trạng thái biển, biểu tượng điểm biển. */

const isNum = (v) => v != null && Number.isFinite(Number(v));

/** Màu theo độ cao sóng (m) trên thang WAVE_SCALE; thiếu số liệu: token --map-no-data. */
export const waveColor = (height) => colorFor(WAVE_SCALE, isNum(height) ? Number(height) : null);

/** Hướng sóng / sóng lừng là hướng sóng TỚI TỪ (độ, như hướng gió): mũi tên chỉ hướng sóng đi = +180°. */
export const towards = (deg) => (isNum(deg) ? (Number(deg) + 180) % 360 : null);

/** Hậu tố lớp màu map-sea-tone--<tone> của trạng thái biển, null nếu không rõ. */
export const seaStateTone = (state) => SEA_STATE_TONE[state] || null;

/** 'Mã WMO 5 (2,5–4 m)' / 'Rough (WMO 5, 2.5–4 m)'; mã lạ thì hiện mã; null khi không có. */
export const seaStateLabel = (state) => (state ? i18n.t(`map:marine.seaStates.${state}`, { defaultValue: state }) : null);

/** Độ cao sóng 1 số lẻ: '1,8 m'; null -> '-'. */
export const formatWave = (m) => formatMeasure(m, 1, ' m');

/** Mực nước so với mực biển trung bình, có dấu: '+0,32 m'. */
export const formatSeaLevel = (m) =>
  isNum(m) ? `${Number(m) > 0 ? '+' : ''}${formatNumber(Number(m), 2)} m` : '-';

/** Kích thước điểm biển theo mức zoom. */
export const marineMarkerSize = (zoom) => (zoom >= MARINE_MARKER.LARGE_FROM_ZOOM ? MARINE_MARKER.LARGE_PX : MARINE_MARKER.SMALL_PX);

const ARROW_SVG =
  '<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">' +
  '<path d="M12 3 L18.5 14 H13.6 V21 H10.4 V14 H5.5 Z" /></svg>';

const iconCache = new Map();

/**
 * Biểu tượng điểm biển: hình tròn màu theo độ cao sóng (giá trị động của thang màu), mũi tên chỉ hướng sóng đi; điểm có
 * cảnh báo (WARNING / DANGER) có viền màu mức. theme: đổi sáng / tối thì tạo lại (màu không có số liệu theo token).
 */
export function marineIcon(point, size, theme) {
  const color = waveColor(point.waveHeight);
  const rotate = towards(point.waveDirection);
  const warn = point.warning === 'DANGER' ? ' map-sea-pt--danger' : point.warning === 'WARNING' ? ' map-sea-pt--warning' : '';
  const key = `${color}|${rotate == null ? '-' : Math.round(rotate)}|${size}|${warn}|${theme}`;
  if (!iconCache.has(key)) {
    iconCache.set(
      key,
      L.divIcon({
        className: 'map-sea-pt-icon',
        html:
          `<span class="map-sea-pt${warn}" style="background:${color}">` +
          (rotate == null
            ? '<span class="map-sea-pt__dot"></span>'
            : `<span class="map-sea-pt__arrow" style="transform:rotate(${Math.round(rotate)}deg)">${ARROW_SVG}</span>`) +
          '</span>',
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      }),
    );
  }
  return iconCache.get(key);
}
