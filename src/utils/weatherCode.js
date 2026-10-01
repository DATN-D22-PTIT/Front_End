import i18n from '@/locales/i18n';

/** Chuyển mã thời tiết WMO (Open-Meteo weather_code) sang icon + mô tả theo ngôn ngữ giao diện (weather:wmo.*). */
const WMO_ICON = {
  0: 'sunny',
  1: 'partly',
  2: 'partly',
  3: 'cloudy',
  45: 'cloudy',
  48: 'cloudy',
  51: 'rain',
  53: 'rain',
  55: 'rain',
  56: 'rain',
  57: 'rain',
  61: 'rain',
  63: 'rain',
  65: 'rain',
  66: 'rain',
  67: 'rain',
  71: 'cloudy',
  73: 'cloudy',
  75: 'cloudy',
  77: 'cloudy',
  80: 'rain',
  81: 'rain',
  82: 'storm',
  85: 'cloudy',
  86: 'cloudy',
  95: 'storm',
  96: 'storm',
  99: 'storm',
};

/** @returns { icon: 'sunny'|'partly'|'cloudy'|'rain'|'storm'|'clear_night'|'cloudy_night', label } */
export function describeWeather(code, isDay = true) {
  const known = Object.prototype.hasOwnProperty.call(WMO_ICON, code);
  const icon = known ? WMO_ICON[code] : 'cloudy';
  const label = i18n.t(known ? `weather:wmo.${code}` : 'weather:wmo.unknown');
  const day = isDay === undefined || isDay === null ? true : Boolean(isDay);
  if (day) return { icon, label: code === 0 ? i18n.t('weather:wmo.clearDay') : label };
  if (icon === 'sunny') return { icon: 'clear_night', label };
  if (icon === 'partly' || icon === 'cloudy') return { icon: 'cloudy_night', label };
  return { icon, label };
}

/** Mã 8 hướng gió, nhãn trong weather:windDirections.* */
const WIND_DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

export const windDirectionText = (dir) => (dir ? i18n.t(`weather:windDirections.${dir}`) : '-');

/** Hướng gió (độ, hướng gió thổi đến từ) sang tên hướng. */
export function windDirectionLabel(deg) {
  if (deg == null || Number.isNaN(Number(deg))) return '-';
  return windDirectionText(WIND_DIRS[Math.round((((Number(deg) % 360) + 360) % 360) / 45) % 8]);
}

export const toDate = (v) => {
  if (!v) return null;
  const d = v instanceof Date ? v : new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};
