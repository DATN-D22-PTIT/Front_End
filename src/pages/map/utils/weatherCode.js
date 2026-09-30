/** Chuyển mã thời tiết WMO (Open-Meteo weather_code) sang icon + mô tả tiếng Việt. */
const WMO = {
  0: ['Trời quang', 'sunny'],
  1: ['Ít mây', 'partly'],
  2: ['Có mây rải rác', 'partly'],
  3: ['Nhiều mây', 'cloudy'],
  45: ['Sương mù', 'cloudy'],
  48: ['Sương mù đóng băng', 'cloudy'],
  51: ['Mưa phùn nhẹ', 'rain'],
  53: ['Mưa phùn', 'rain'],
  55: ['Mưa phùn dày', 'rain'],
  56: ['Mưa phùn lạnh', 'rain'],
  57: ['Mưa phùn lạnh dày', 'rain'],
  61: ['Mưa nhỏ', 'rain'],
  63: ['Mưa vừa', 'rain'],
  65: ['Mưa to', 'rain'],
  66: ['Mưa lạnh', 'rain'],
  67: ['Mưa lạnh to', 'rain'],
  71: ['Tuyết nhẹ', 'cloudy'],
  73: ['Tuyết', 'cloudy'],
  75: ['Tuyết dày', 'cloudy'],
  77: ['Mưa tuyết', 'cloudy'],
  80: ['Mưa rào nhẹ', 'rain'],
  81: ['Mưa rào', 'rain'],
  82: ['Mưa rào rất to', 'storm'],
  85: ['Mưa tuyết nhẹ', 'cloudy'],
  86: ['Mưa tuyết to', 'cloudy'],
  95: ['Dông', 'storm'],
  96: ['Dông kèm mưa đá', 'storm'],
  99: ['Dông kèm mưa đá lớn', 'storm'],
};

/** @returns { icon: 'sunny'|'partly'|'cloudy'|'rain'|'storm'|'clear_night'|'cloudy_night', label } */
export function describeWeather(code, isDay = true) {
  const [label, icon] = WMO[code] || ['Không rõ', 'cloudy'];
  const day = isDay === undefined || isDay === null ? true : Boolean(isDay);
  if (day) return { icon, label: code === 0 ? 'Nắng' : label };
  if (icon === 'sunny') return { icon: 'clear_night', label };
  if (icon === 'partly' || icon === 'cloudy') return { icon: 'cloudy_night', label };
  return { icon, label };
}

const DIRS = ['Bắc', 'Đông Bắc', 'Đông', 'Đông Nam', 'Nam', 'Tây Nam', 'Tây', 'Tây Bắc'];

/** Hướng gió (độ, hướng gió thổi đến từ) sang tên hướng. */
export function windDirectionLabel(deg) {
  if (deg == null || Number.isNaN(Number(deg))) return '-';
  return DIRS[Math.round((((Number(deg) % 360) + 360) % 360) / 45) % 8];
}

export const toDate = (v) => {
  if (!v) return null;
  const d = v instanceof Date ? v : new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};
