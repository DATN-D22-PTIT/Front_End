const pad = (n) => String(n).padStart(2, '0');

export const formatTime = (d) => (d ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : '-');

export const formatDate = (d) => (d ? `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}` : '-');

export const formatDateTime = (d) => (d ? `${formatDate(d)} ${formatTime(d)}` : '-');

export function timeAgo(minutes) {
  if (minutes < 1) return 'Vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} giờ trước`;
  return `${Math.floor(minutes / 1440)} ngày trước`;
}

/** Nhiệt độ theo đơn vị người dùng chọn (UC6.4). */
export function formatTemp(celsius, unit = 'C', withUnit = true) {
  if (celsius == null) return '-';
  const v = unit === 'F' ? Math.round((celsius * 9) / 5 + 32) : Math.round(celsius);
  return withUnit ? `${v}°${unit}` : `${v}°`;
}

export function formatWind(kmh, unit = 'kmh') {
  if (kmh == null) return '-';
  return unit === 'ms' ? `${(kmh / 3.6).toFixed(1)} m/s` : `${Math.round(kmh)} km/h`;
}

export const formatNumber = (value, digits = 0) =>
  value == null ? '-' : Number(value).toLocaleString('vi-VN', { maximumFractionDigits: digits });

/** Khác biệt có dấu, dùng cho bảng đối chiếu. */
export function signed(value, digits = 0, unit = '') {
  if (value == null || Number.isNaN(value)) return '-';
  const v = Number(value.toFixed(digits));
  if (v === 0) return `0${unit}`;
  return `${v > 0 ? '+' : ''}${v.toLocaleString('vi-VN', { maximumFractionDigits: digits })}${unit}`;
}
