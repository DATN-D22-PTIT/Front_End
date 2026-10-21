import { MS_TO_KMH } from '@/constants/data';
import { formatMeasure, tempUnitLabel, toTempUnit, toWindUnit, windDigits, windUnitLabel } from '@/utils/format';

/**
 * Giá trị chỉ số thời tiết của API (°C, %, mm, m/s, hPa) theo đơn vị người dùng chọn (UC6.4): nhiệt độ °C / °F,
 * gió km/h / m/s; chỉ số khác giữ nguyên. null -> null.
 */
export function metricValue(metric, raw, prefs) {
  if (raw == null || Number.isNaN(Number(raw))) return null;
  const v = Number(raw);
  if (metric.kind === 'temp') return toTempUnit(v, prefs.tempUnit);
  if (metric.kind === 'wind') return toWindUnit(v * MS_TO_KMH, prefs.windUnit);
  return v;
}

/** Ký hiệu đơn vị hiển thị (có khoảng trắng đầu nếu cần), vd. '°C', ' km/h', '%', ' mm'. */
export function metricUnit(metric, prefs) {
  if (metric.kind === 'temp') return tempUnitLabel(prefs.tempUnit);
  if (metric.kind === 'wind') return ` ${windUnitLabel(prefs.windUnit)}`;
  return metric.unit ?? '';
}

/** Số chữ số thập phân khi hiển thị. */
export const metricDigits = (metric, prefs) => (metric.kind === 'wind' ? windDigits(prefs.windUnit) : metric.digits ?? 1);

/** Chuỗi hiển thị một giá trị (vd. '27,4°C', '3,2 m/s'); null -> '-'. */
export const metricText = (metric, raw, prefs) =>
  formatMeasure(metricValue(metric, raw, prefs), metricDigits(metric, prefs), metricUnit(metric, prefs));
