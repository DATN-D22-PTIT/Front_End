import i18n from '@/locales/i18n';
import { getLayer } from '@/constants/mapLayers';
import { DELTA_PALETTES, METRIC_QUANTITY, MS_TO_KMH, PARAM_KINDS, SIM_METRICS } from '@/constants/simulation';
import { formatMeasure, signed, tempUnitLabel, toTempDelta, toTempUnit, toWindUnit, windDigits, windUnitLabel } from '@/utils/format';

/**
 * Định dạng chỉ số mô phỏng theo đơn vị người dùng chọn (UC6.4). Giá trị backend: °C, %, mm/h, m/s, hPa, %; chỉ nhiệt độ
 * và gió đổi đơn vị (gió m/s -> km/h rồi theo tùy chọn). Chênh lệch nhiệt độ chỉ nhân 9/5 (toTempDelta).
 */

/** Chỉ số theo khóa (temp...) hoặc tên tham số (temperature...), không phân biệt hoa thường (vd. metricType của đánh giá). */
export function metricMeta(key) {
  if (!key) return null;
  const k = String(key).toLowerCase();
  return SIM_METRICS.find((m) => m.key.toLowerCase() === k || m.param.toLowerCase() === k) || null;
}
export const metricByParam = (param) => SIM_METRICS.find((m) => m.param === param) || null;
export const metricLabel = (meta, fallback = '') => (meta ? i18n.t(meta.labelKey) : fallback);

/** Ký hiệu đơn vị hiển thị (°C / °F, km/h / m/s, %...). */
export function displayUnit(meta, prefs) {
  if (meta?.quantity === METRIC_QUANTITY.TEMP) return tempUnitLabel(prefs?.tempUnit);
  if (meta?.quantity === METRIC_QUANTITY.WIND) return windUnitLabel(prefs?.windUnit);
  return meta?.unit ?? '';
}

/** Số chữ số thập phân khi hiện giá trị (gió km/h làm tròn, m/s 1 số lẻ). */
export const displayDigits = (meta, prefs) => (meta?.quantity === METRIC_QUANTITY.WIND ? windDigits(prefs?.windUnit) : meta?.digits ?? 1);

/** Hậu tố đơn vị: '°C' và '%' viết liền số, đơn vị khác cách một khoảng ('3 mm', '1.008 hPa'). */
export const unitSuffix = (unit) => (!unit ? '' : unit.startsWith('°') || unit === '%' ? unit : ` ${unit}`);

/** Giá trị backend -> số theo đơn vị hiển thị (chưa làm tròn); null giữ null. */
export function toDisplay(meta, value, prefs) {
  if (value == null) return null;
  if (meta?.quantity === METRIC_QUANTITY.TEMP) return toTempUnit(value, prefs?.tempUnit);
  if (meta?.quantity === METRIC_QUANTITY.WIND) return toWindUnit(value * MS_TO_KMH, prefs?.windUnit);
  return value;
}

/** Chênh lệch / sai số (MAE, RMSE, bias) backend -> đơn vị hiển thị. */
export function toDisplayDelta(meta, delta, prefs) {
  if (delta == null) return null;
  if (meta?.quantity === METRIC_QUANTITY.TEMP) return toTempDelta(delta, prefs?.tempUnit);
  if (meta?.quantity === METRIC_QUANTITY.WIND) return toWindUnit(delta * MS_TO_KMH, prefs?.windUnit);
  return delta;
}

/** '25,3°C', '12 km/h', '1.008,2 hPa'; null -> '-'. */
export const formatMetric = (meta, value, prefs, digits = displayDigits(meta, prefs)) =>
  formatMeasure(toDisplay(meta, value, prefs), digits, unitSuffix(displayUnit(meta, prefs)));

/** Chênh lệch có dấu: '+2,1°C', '-3 %'. Gió km/h vẫn lấy 1 số lẻ để thấy được chênh lệch nhỏ. */
export const formatMetricDelta = (meta, delta, prefs) =>
  signed(toDisplayDelta(meta, delta, prefs), Math.max(1, displayDigits(meta, prefs)), unitSuffix(displayUnit(meta, prefs)));

/** true nếu chênh lệch còn khác 0 sau khi làm tròn như lúc hiển thị (formatMetricDelta). */
export function isVisibleDelta(meta, delta, prefs) {
  const v = toDisplayDelta(meta, delta, prefs);
  return v != null && Number(v.toFixed(Math.max(1, displayDigits(meta, prefs)))) !== 0;
}

/** Sai số (không dấu). */
export const formatMetricError = (meta, value, prefs) =>
  formatMeasure(toDisplayDelta(meta, value, prefs), Math.max(1, displayDigits(meta, prefs)), unitSuffix(displayUnit(meta, prefs)));

/** Giá trị theo đơn vị gốc của lớp màu trang Bản đồ (°C, km/h, mm, %, hPa) để lớp tự đổi đơn vị và tô màu. */
export const toLayerValue = (meta, value) =>
  value == null ? null : meta?.quantity === METRIC_QUANTITY.WIND ? value * MS_TO_KMH : value;

/** Lớp màu chế độ "giá trị mô phỏng": dùng lại lớp của trang Bản đồ. */
export const predictedLayer = (meta) => getLayer(meta.layerKey);

/** Làm tròn biên độ thang màu về 2 chữ số có nghĩa (vd. 9 °F, 18 km/h). */
const niceSpan = (v) => Number(Number(v).toPrecision(2));

/**
 * Lớp màu chế độ "chênh lệch so với nền": thang phân kỳ đối xứng quanh 0 theo đơn vị hiển thị (giá trị truyền vào đã đổi
 * bằng toDisplayDelta), biên độ theo chênh lệch lớn nhất (maxDelta, đơn vị backend; tối thiểu deltaSpanMin); không có quantity nên chú giải / tooltip không đổi đơn vị lần nữa.
 */
export function deltaLayer(meta, prefs, maxDelta, label) {
  const span = niceSpan(toDisplayDelta(meta, Math.max(maxDelta || 0, meta.deltaSpanMin), prefs));
  const colors = DELTA_PALETTES[meta.deltaPalette] || DELTA_PALETTES.WARM;
  const marks = [-span, -span / 2, 0, span / 2, span];
  return {
    key: `delta-${meta.key}`,
    label,
    unit: displayUnit(meta, prefs),
    digits: Math.max(1, displayDigits(meta, prefs)),
    stops: marks.map((v, i) => [v, colors[i]]),
    ticks: marks,
  };
}

/** Số chữ số thập phân theo bước của thanh trượt (0.5 -> 1). */
export const stepDigits = (step) => (String(step ?? '').split('.')[1] || '').length;

/**
 * Đơn vị + hàm đổi hiển thị của một tham số điều chỉnh (/simulation/params): PERCENT luôn là %, DELTA theo đơn vị chỉ số
 * (nhiệt độ theo °C / °F người dùng chọn); tham số lạ dùng unit backend trả.
 */
export function paramDisplay(param, prefs) {
  const meta = metricByParam(param.key);
  if (param.kind === PARAM_KINDS.PERCENT) return { meta, unit: '%', toDisplay: (v) => v };
  if (!meta) return { meta, unit: unitSuffix(param.unit || ''), toDisplay: (v) => v };
  return { meta, unit: unitSuffix(displayUnit(meta, prefs)), toDisplay: (v) => toDisplayDelta(meta, v, prefs) };
}

/** '+2°C' / '+30%' cho một giá trị điều chỉnh. */
export function formatParamValue(param, value, prefs) {
  const { unit, toDisplay: conv } = paramDisplay(param, prefs);
  const digits = Math.max(stepDigits(param.step), param.kind === PARAM_KINDS.DELTA && metricByParam(param.key)?.quantity ? 1 : 0);
  return signed(conv(value), digits, unit);
}
