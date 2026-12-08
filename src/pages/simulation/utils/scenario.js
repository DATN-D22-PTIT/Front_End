import { AREA_TYPES, DAY_MS, HOUR_MS, SIM_DEFAULTS, SIM_FORM, SIM_MODES } from '@/constants/simulation';
import { toDate } from '@/utils/weatherCode';
import { regionsInPolygon } from './areaIntersect';

/**
 * Chuyển đổi kịch bản mô phỏng giữa form (trang) và API (POST/PUT /simulation/scenarios), kiểm tra hợp lệ phía client
 * (backend kiểm tra lại theo /params và /limits). Vùng vẽ tay trong form: points [[lat, lon], ...]; API: GeoJSON Polygon
 * [[[lon, lat], ..., điểm đầu]].
 */

const err = (key, options) => ({ key: `simulation:errors.${key}`, options });

/** Giờ tròn kế tiếp. */
export function nextHour(now = new Date()) {
  const d = new Date(now);
  d.setMinutes(0, 0, 0);
  return new Date(d.getTime() + SIM_DEFAULTS.START_OFFSET_HOURS * HOUR_MS);
}

/** Giá trị điều chỉnh mặc định theo /simulation/params (defaultValue, thường 0). */
export const defaultValues = (params = []) => Object.fromEntries(params.map((p) => [p.key, p.defaultValue ?? 0]));

/** Form kịch bản mới. */
export function emptyForm({ params, limits, regionCode }) {
  const maxHours = limits?.maxHours ?? SIM_DEFAULTS.DEFAULT_HOURS;
  return {
    id: null,
    name: '',
    description: '',
    areaType: AREA_TYPES.PROVINCE,
    regionCode: regionCode || null,
    zoneCode: null,
    customAreas: [],
    start: nextHour(),
    hours: Math.min(SIM_DEFAULTS.DEFAULT_HOURS, maxHours),
    mode: SIM_MODES.SHOCK,
    values: defaultValues(params),
  };
}

const samePoint = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];

/** GeoJSON Polygon -> [[lat, lon], ...] (bỏ điểm đóng vòng). */
export function polygonToPoints(polygon) {
  const ring = polygon?.coordinates?.[0];
  if (!Array.isArray(ring)) return [];
  const points = ring.map(([lon, lat]) => [lat, lon]);
  if (points.length > 1 && samePoint(points[0], points[points.length - 1])) points.pop();
  return points;
}

/** [[lat, lon], ...] -> GeoJSON Polygon (vòng ngoài khép kín). */
export function pointsToPolygon(points) {
  const ring = points.map(([lat, lon]) => [lon, lat]);
  if (ring.length && !samePoint(ring[0], ring[ring.length - 1])) ring.push(ring[0]);
  return { type: 'Polygon', coordinates: [ring] };
}

let areaSeq = 0;
/** Khóa React của một vùng vẽ tay (không gửi lên backend). */
export const newAreaKey = () => `area-${(areaSeq += 1)}`;

/** Thông tin vùng của kịch bản từ API (chấp nhận cả dạng area { ... } và các trường đã lưu targetRegionCode / targetZoneCode). */
export function scenarioArea(s) {
  const area = s?.area || {};
  const customAreas = area.customAreas ?? s?.customAreas ?? [];
  const regionCode = area.regionCode ?? s?.targetRegionCode ?? null;
  const zoneCode = area.zoneCode ?? s?.targetZoneCode ?? null;
  const type = area.type ?? s?.areaType ?? (customAreas.length ? AREA_TYPES.CUSTOM : zoneCode ? AREA_TYPES.ZONE : AREA_TYPES.PROVINCE);
  return { type, regionCode, zoneCode, customAreas };
}

/** Thời gian của kịch bản: { start: Date | null, end: Date | null, hours }. */
export function scenarioPeriod(s) {
  const start = toDate(s?.period?.start);
  const end = toDate(s?.period?.end);
  const hours = s?.period?.hours ?? (start && end ? Math.round((end - start) / HOUR_MS) : null);
  return { start, end: end || (start && hours ? new Date(start.getTime() + hours * HOUR_MS) : null), hours };
}

/** Kịch bản đã lưu -> form (sửa / chạy lại). */
export function scenarioToForm(s, params) {
  const area = scenarioArea(s);
  const period = scenarioPeriod(s);
  const adjusted = Object.fromEntries(Object.entries(s?.adjustedParams || {}).filter(([, v]) => v != null));
  return {
    id: s.id,
    name: s.name || '',
    description: s.description || '',
    areaType: area.type,
    regionCode: area.regionCode,
    zoneCode: area.zoneCode,
    customAreas: area.customAreas.map((a) => ({
      key: newAreaKey(),
      name: a.name || '',
      points: polygonToPoints(a.polygon),
      // Tham số riêng của vùng (nếu có) được giữ nguyên khi lưu lại, trang chưa cho sửa.
      adjustedParams: a.adjustedParams || null,
    })),
    start: period.start || nextHour(),
    hours: period.hours || SIM_DEFAULTS.DEFAULT_HOURS,
    mode: s.mode || SIM_MODES.SHOCK,
    values: { ...defaultValues(params), ...adjusted },
  };
}

/** Form -> body POST/PUT /simulation/scenarios. */
export function formToPayload(form, params) {
  const area = { type: form.areaType };
  if (form.areaType === AREA_TYPES.PROVINCE) area.regionCode = form.regionCode;
  if (form.areaType === AREA_TYPES.ZONE) area.zoneCode = form.zoneCode;
  if (form.areaType === AREA_TYPES.CUSTOM) {
    area.customAreas = form.customAreas.map((a) => ({
      name: a.name.trim() || undefined,
      polygon: pointsToPolygon(a.points),
      adjustedParams: a.adjustedParams || undefined,
    }));
  }
  const keys = params?.length ? params.map((p) => p.key) : Object.keys(form.values);
  return {
    name: form.name.trim(),
    description: form.description.trim() || undefined,
    area,
    period: { start: form.start ? form.start.toISOString() : null, hours: form.hours },
    adjustedParams: Object.fromEntries(keys.map((k) => [k, Number(form.values[k] ?? 0)])),
    mode: form.mode || SIM_MODES.SHOCK,
  };
}

/**
 * Mã tỉnh vùng áp dụng phủ (phía client, để xem trước): tỉnh đã chọn / các tỉnh của vùng khí hậu / tỉnh giao với vùng vẽ
 * (ước tính, xem areaIntersect; backend tính chính xác bằng $geoIntersects khi lưu).
 */
export function affectedRegionCodes(form, { zones, geojson }) {
  if (form.areaType === AREA_TYPES.PROVINCE) return form.regionCode ? [form.regionCode] : [];
  if (form.areaType === AREA_TYPES.ZONE) return zones?.find((z) => z.code === form.zoneCode)?.regionCodes ?? [];
  const codes = new Set();
  form.customAreas.forEach((a) => regionsInPolygon(geojson, a.points).forEach((c) => codes.add(c)));
  return [...codes];
}

/** Kiểm tra form; trả { field: { key, options } } (dịch lúc render). */
export function validateForm(form, { limits, regionCodes, now = new Date() }) {
  const e = {};
  const name = form.name.trim();
  if (!name) e.name = err('nameRequired');
  else if (name.length > SIM_FORM.NAME_MAX) e.name = err('nameTooLong', { max: SIM_FORM.NAME_MAX });

  if (form.areaType === AREA_TYPES.PROVINCE && !form.regionCode) e.area = err('provinceRequired');
  else if (form.areaType === AREA_TYPES.ZONE && !form.zoneCode) e.area = err('zoneRequired');
  else if (form.areaType === AREA_TYPES.CUSTOM && !form.customAreas.length) e.area = err('customRequired');
  else if (!regionCodes.length) e.area = err('areaEmpty');
  else if (limits?.maxRegions && regionCodes.length > limits.maxRegions) e.area = err('tooManyRegions', { max: limits.maxRegions });

  if (!form.start) e.start = err('startRequired');
  else if (limits?.maxPastDays != null && form.start.getTime() < now.getTime() - limits.maxPastDays * DAY_MS) {
    e.start = err('startTooEarly', { days: limits.maxPastDays });
  }
  const maxHours = limits?.maxHours;
  if (!Number.isInteger(form.hours) || form.hours < 1 || (maxHours && form.hours > maxHours)) {
    e.hours = err('hoursRange', { max: maxHours ?? '-' });
  } else if (form.start && limits?.maxFutureDays != null) {
    const end = form.start.getTime() + form.hours * HOUR_MS;
    if (end > now.getTime() + limits.maxFutureDays * DAY_MS) e.hours = err('endTooLate', { days: limits.maxFutureDays });
  }
  return e;
}
