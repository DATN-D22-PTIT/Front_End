import L from 'leaflet';
import i18n from '@/locales/i18n';
import { formatNumber, formatWind } from '@/utils/format';
import { toDate } from '@/utils/weatherCode';
import { BEAUFORT_KMH, STORM_CATEGORIES, STORM_CATEGORY_TONE, STORM_MARKER } from '../constants/storm';

/**
 * Bão / ATNĐ (GET /map/storms): chuẩn hóa dữ liệu, tên cấp / cấp gió theo ngôn ngữ và đơn vị người dùng chọn (UC6.4),
 * biểu tượng vị trí hiện tại.
 */

const isLatLon = (p) => p != null && Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lon));
const toPoint = (p) => ({ ...p, lat: Number(p.lat), lon: Number(p.lon), at: toDate(p.time) });
const timeOf = (p) => p?.at?.getTime() ?? 0;

/** Hậu tố lớp màu map-storm-c--<tone> theo cấp (cấp lạ: 'low'). */
export const categoryTone = (category) => STORM_CATEGORY_TONE[category] || STORM_CATEGORY_TONE.LOW;

/** Thứ hạng cấp (0 = dưới cấp 6), cấp lạ = 0. */
export const categoryRank = (category) => Math.max(0, STORM_CATEGORIES.indexOf(category));

/** 'Bão mạnh' / 'Severe tropical storm'; cấp lạ thì hiện mã. */
export const categoryLabel = (category) =>
  category ? i18n.t(`map:storm.categories.${category}`, { defaultValue: category }) : '';

/** 'cấp 10-11' / 'Beaufort 10–11'; cấp lạ -> ''. */
export const categoryLevels = (category) =>
  category ? i18n.t(`map:storm.categoryLevels.${category}`, { defaultValue: '' }) : '';

/** Cấp gió Beaufort (1..17) theo tốc độ km/h; null khi thiếu số liệu, 0 khi lặng gió. */
export function beaufort(kmh) {
  if (kmh == null || !Number.isFinite(Number(kmh))) return null;
  return BEAUFORT_KMH.filter((b) => Number(kmh) >= b).length;
}

/** '120 km/h (cấp 12)' theo đơn vị gió người dùng chọn; null -> '-'. */
export function stormWindText(kmh, prefs) {
  if (kmh == null || !Number.isFinite(Number(kmh))) return '-';
  const speed = formatWind(Number(kmh), prefs?.windUnit);
  const level = beaufort(kmh);
  return level ? i18n.t('map:storm.windWithLevel', { speed, level }) : speed;
}

/** '17,2° Bắc, 114,5° Đông' (vùng theo dõi chỉ ở Bắc bán cầu, Đông bán cầu). */
export const coordText = (lat, lon) =>
  i18n.t('map:storm.coord', { lat: formatNumber(Number(lat), 1), lon: formatNumber(Number(lon), 1) });

/**
 * Một cơn bão: đường đi sắp theo thời gian (bỏ điểm thiếu tọa độ), vị trí hiện tại (position, thiếu thì lấy điểm quá khứ
 * cuối cùng). Không có vị trí nào -> null.
 */
export function normalizeStorm(storm) {
  if (!storm?.id) return null;
  const track = (Array.isArray(storm.track) ? storm.track : [])
    .filter(isLatLon)
    .map(toPoint)
    .sort((a, b) => timeOf(a) - timeOf(b));
  const position = isLatLon(storm.position)
    ? toPoint(storm.position)
    : [...track].reverse().find((p) => !p.forecast) || track[0] || null;
  if (!position) return null;
  return { ...storm, track, position };
}

/** Danh sách bão: đang hoạt động trước, ảnh hưởng Việt Nam trước, rồi cấp mạnh trước. */
export function normalizeStorms(list) {
  return (Array.isArray(list) ? list : [])
    .map(normalizeStorm)
    .filter(Boolean)
    .sort(
      (a, b) =>
        Number(Boolean(b.active)) - Number(Boolean(a.active)) ||
        Number(Boolean(b.affectsVietnam)) - Number(Boolean(a.affectsVietnam)) ||
        categoryRank(b.category) - categoryRank(a.category) ||
        (Number(b.maxWindKmh) || 0) - (Number(a.maxWindKmh) || 0),
    );
}

const samePlace = (a, b) => a && b && a.lat === b.lat && a.lon === b.lon;

/**
 * Hai đoạn đường đi: đã qua (nét liền, kết thúc tại vị trí hiện tại) và dự báo (nét đứt, bắt đầu từ vị trí hiện tại).
 * @returns { past: [[lat, lon]], forecast: [[lat, lon]], forecastPoints: [điểm dự báo] }
 */
export function splitTrack(storm) {
  const pastPoints = storm.track.filter((p) => !p.forecast);
  const forecastPoints = storm.track.filter((p) => p.forecast);
  const pos = storm.position;
  const past = pastPoints.map((p) => [p.lat, p.lon]);
  if (pos && !samePlace(pastPoints[pastPoints.length - 1], pos) && timeOf(pos) >= timeOf(pastPoints[pastPoints.length - 1])) {
    past.push([pos.lat, pos.lon]);
  }
  const forecast = forecastPoints.length ? [[pos.lat, pos.lon], ...forecastPoints.map((p) => [p.lat, p.lon])] : [];
  return { past, forecast, forecastPoints };
}

/** Khung bao mọi đường đi, vị trí và vùng nón của các cơn bão (L.LatLngBounds) hoặc null. */
export function stormsBounds(storms) {
  let bounds = null;
  const add = (b) => {
    if (!b?.isValid?.()) return;
    bounds = bounds ? bounds.extend(b) : L.latLngBounds(b.getSouthWest(), b.getNorthEast());
  };
  storms.forEach((s) => {
    const pts = [s.position, ...s.track].filter(Boolean).map((p) => [p.lat, p.lon]);
    if (pts.length) add(L.latLngBounds(pts));
    if (s.cone) {
      try {
        add(L.geoJSON(s.cone).getBounds());
      } catch {
        // hình học nón không hợp lệ: bỏ qua
      }
    }
  });
  return bounds;
}

// Ký hiệu xoáy thuận nhiệt đới (Bắc bán cầu: hai nhánh xoáy ngược chiều kim đồng hồ quanh tâm).
const CYCLONE_SVG =
  '<svg viewBox="-12 -12 24 24" width="100%" height="100%" aria-hidden="true">' +
  '<circle r="4.6" />' +
  '<path d="M-1.2,-4.4 C-6.5,-6.2 -10.4,-3 -11,3.2 M1.2,4.4 C6.5,6.2 10.4,3 11,-3.2" /></svg>';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const iconCache = new Map();

/**
 * Biểu tượng vị trí hiện tại của bão: ký hiệu xoáy màu theo cấp (lớp map-storm-c--<tone>), tên bão bên phải; bão đang hoạt
 * động có vòng sáng (tắt hiệu ứng khi người dùng chọn giảm chuyển động).
 */
export function stormIcon(storm) {
  const tone = categoryTone(storm.position?.category || storm.category);
  const active = Boolean(storm.active);
  const key = `${tone}|${active}|${storm.name}`;
  if (!iconCache.has(key)) {
    const size = STORM_MARKER.ICON_PX;
    iconCache.set(
      key,
      L.divIcon({
        className: 'map-storm-pos-icon',
        html:
          `<span class="map-storm-pos map-storm-c--${tone}${active ? ' is-active' : ''}">` +
          `<span class="map-storm-pos__symbol">${CYCLONE_SVG}</span>` +
          `${storm.name ? `<span class="map-storm-pos__name">${esc(storm.name)}</span>` : ''}</span>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      }),
    );
  }
  return iconCache.get(key);
}
