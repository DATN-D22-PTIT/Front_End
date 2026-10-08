import i18n from '@/locales/i18n';
import { currentIntl, formatMeasure, formatWeekday } from '@/utils/format';

/**
 * Định dạng hiển thị dùng chung trong trang Dự báo (thiếu số liệu -> '-'). Nhiệt độ / gió vẫn đi qua formatTemp /
 * formatWind của utils/format để theo đơn vị người dùng chọn; các đơn vị ở đây là SI cố định.
 */

/** Phần trăm làm tròn (độ ẩm, mây, khả năng mưa...). */
export const pct = (v) => (v == null ? '-' : `${Math.round(v)}%`);

export const mm = (v, digits = 1) => formatMeasure(v, digits, ' mm');
export const meters = (v) => formatMeasure(v, 0, ' m');
export const hpa = (v, digits = 1) => formatMeasure(v, digits, ' hPa');
export const wm2 = (v) => formatMeasure(v, 0, ' W/m²');
export const jkg = (v) => formatMeasure(v, 0, ' J/kg');
export const kpa = (v) => formatMeasure(v, 2, ' kPa');
export const km = (v) => formatMeasure(v, 1, ' km');

/** Số phút (vd. thời gian nắng trong một giờ). */
export const minutesText = (v) => (v == null ? '-' : i18n.t('forecast:units.minutes', { value: Math.round(v) }));

/** Khoảng thời gian tính bằng giờ (số thực) -> "11 giờ 42 phút" / "11 h 42 min"; '-' nếu thiếu. */
export function durationText(hours) {
  if (hours == null || !Number.isFinite(Number(hours))) return '-';
  const totalMin = Math.round(Number(hours) * 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (!h) return i18n.t('forecast:units.minutes', { value: m });
  return i18n.t('forecast:units.hoursMinutes', { h, m });
}

/** Ngày dạng "Thứ Ba, 7/10" theo ngôn ngữ hiện tại (chữ đầu viết hoa). */
export function dayText(d) {
  if (!d) return '-';
  const w = formatWeekday(d, 'long');
  const date = new Intl.DateTimeFormat(currentIntl(), { day: 'numeric', month: 'numeric' }).format(d);
  return `${w.charAt(0).toLocaleUpperCase(currentIntl()) + w.slice(1)}, ${date}`;
}

/** Ngày ngắn "7/10" theo ngôn ngữ hiện tại. */
export const shortDate = (d) => (d ? new Intl.DateTimeFormat(currentIntl(), { day: 'numeric', month: 'numeric' }).format(d) : '-');
