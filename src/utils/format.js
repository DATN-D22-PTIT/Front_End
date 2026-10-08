import i18n from '@/locales/i18n';
import { getLanguage } from '@/locales';

/** Locale Intl của ngôn ngữ giao diện hiện tại (vd. vi-VN, en-US). */
export const currentIntl = () => getLanguage(i18n.resolvedLanguage || i18n.language).intl;

const fmt = (options) => new Intl.DateTimeFormat(currentIntl(), options);

export const formatTime = (d) => (d ? fmt({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d) : '-');

export const formatDate = (d) => (d ? fmt({ day: '2-digit', month: '2-digit', year: 'numeric' }).format(d) : '-');

export const formatDateTime = (d) => (d ? `${formatDate(d)} ${formatTime(d)}` : '-');

/** Thứ trong tuần theo ngôn ngữ hiện tại; style: 'long' | 'short'. */
export const formatWeekday = (d, style = 'short') => (d ? fmt({ weekday: style }).format(d) : '-');

export function timeAgo(minutes) {
  if (minutes < 1) return i18n.t('common:time.justNow');
  if (minutes < 60) return i18n.t('common:time.minutesAgo', { count: minutes });
  if (minutes < 1440) return i18n.t('common:time.hoursAgo', { count: Math.floor(minutes / 60) });
  return i18n.t('common:time.daysAgo', { count: Math.floor(minutes / 1440) });
}

/** °C -> số theo đơn vị nhiệt người dùng chọn ('C' | 'F'), chưa làm tròn (UC6.4). */
export const toTempUnit = (celsius, unit = 'C') => (celsius == null || unit !== 'F' ? celsius : (celsius * 9) / 5 + 32);

/**
 * Chênh lệch nhiệt độ (sai số MAE, mức tăng/giảm khi mô phỏng) °C -> đơn vị người dùng chọn.
 * Khác toTempUnit: chênh lệch chỉ nhân 9/5, không cộng 32 (chênh 2 °C = chênh 3,6 °F).
 */
export const toTempDelta = (deltaC, unit = 'C') => (deltaC == null || unit !== 'F' ? deltaC : (deltaC * 9) / 5);

/** km/h -> số theo đơn vị gió người dùng chọn ('kmh' | 'ms'), chưa làm tròn (UC6.4). */
export const toWindUnit = (kmh, unit = 'kmh') => (kmh == null || unit !== 'ms' ? kmh : kmh / 3.6);

/** Ký hiệu đơn vị nhiệt: '°C' | '°F'. */
export const tempUnitLabel = (unit = 'C') => `°${unit}`;

/** Ký hiệu đơn vị gió: 'km/h' | 'm/s'. */
export const windUnitLabel = (unit = 'kmh') => (unit === 'ms' ? 'm/s' : 'km/h');

/** Số chữ số thập phân khi hiện tốc độ gió: m/s lấy 1 số lẻ, km/h làm tròn. */
export const windDigits = (unit = 'kmh') => (unit === 'ms' ? 1 : 0);

/** Nhiệt độ theo đơn vị người dùng chọn (UC6.4). */
export function formatTemp(celsius, unit = 'C', withUnit = true) {
  if (celsius == null) return '-';
  const v = Math.round(toTempUnit(celsius, unit));
  return withUnit ? `${v}${tempUnitLabel(unit)}` : `${v}°`;
}

/** Tốc độ gió (đầu vào km/h) theo đơn vị người dùng chọn (UC6.4). */
export function formatWind(kmh, unit = 'kmh') {
  if (kmh == null) return '-';
  const v = toWindUnit(kmh, unit);
  return `${unit === 'ms' ? formatNumber(v, 1) : Math.round(v)} ${windUnitLabel(unit)}`;
}

export const formatNumber = (value, digits = 0) =>
  value == null ? '-' : Number(value).toLocaleString(currentIntl(), { maximumFractionDigits: digits });

/** Khác biệt có dấu, dùng cho bảng đối chiếu. */
export function signed(value, digits = 0, unit = '') {
  if (value == null || Number.isNaN(value)) return '-';
  const v = Number(value.toFixed(digits));
  if (v === 0) return `0${unit}`;
  return `${v > 0 ? '+' : ''}${v.toLocaleString(currentIntl(), { maximumFractionDigits: digits })}${unit}`;
}

/** Số kèm đơn vị (vd. formatMeasure(12.34, 1, ' mm') -> '12,3 mm'); null -> '-'. */
export const formatMeasure = (value, digits = 0, unit = '') => (value == null ? '-' : `${formatNumber(value, digits)}${unit}`);

/** Số rút gọn cho trục biểu đồ (vd. 12.500 -> '12,5 N' / '12.5K' theo ngôn ngữ); null -> '-'. */
export const formatCompact = (value) =>
  value == null
    ? '-'
    : Number(value).toLocaleString(currentIntl(), { notation: 'compact', maximumFractionDigits: 1 });

/** Thứ (ngắn) + giờ theo ngôn ngữ hiện tại, vd. 'Th 5 15:00' / 'Thu 15:00'. */
export const formatDayTime = (d) => (d ? `${formatWeekday(d)} ${formatTime(d)}` : '-');

/**
 * Thứ rút gọn + giờ cho nhãn trục biểu đồ nhiều ngày, vd. 'T5 04:00' / 'Thu 04:00': dùng dạng thứ hẹp khi không mơ hồ
 * (tiếng Việt 'T5', 'CN'), dạng hẹp chỉ 1 chữ (tiếng Anh 'T' = Tue / Thu) thì dùng dạng ngắn.
 */
export function formatAxisDayTime(d) {
  if (!d) return '-';
  const narrow = fmt({ weekday: 'narrow' }).format(d);
  return `${narrow.length > 1 ? narrow : formatWeekday(d)} ${formatTime(d)}`;
}

/** Ngày / tháng ngắn theo ngôn ngữ hiện tại, vd. '07/10' / '10/07'. */
export const formatDayMonth = (d) => (d ? fmt({ day: '2-digit', month: '2-digit' }).format(d) : '-');
