/**
 * Chuyển dữ liệu API service2 (Module 2) sang cấu trúc `weather` mà các component
 * CurrentHero / HourlyTab / DailyTab / CompareTab đang dùng.
 *
 * Quy ước đơn vị backend: nhiệt độ °C, gió m/s, tầm nhìn m, xác suất mưa 0–1.
 * UI dùng: gió km/h (formatWind nhận km/h), tầm nhìn km, khả năng mưa %.
 */

const WIND_DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

/** Mã nhóm thời tiết service2 -> khóa icon của WeatherIcon (thêm hậu tố _night khi ban đêm). */
function conditionKey(code, isDay) {
  switch (code) {
    case 'CLEAR':
    case 'MAINLY_CLEAR':
      return isDay ? 'sunny' : 'clear_night';
    case 'PARTLY_CLOUDY':
      return isDay ? 'partly' : 'cloudy_night';
    case 'OVERCAST':
    case 'FOG':
    case 'SNOW':
      return isDay ? 'cloudy' : 'cloudy_night';
    case 'DRIZZLE':
    case 'RAIN':
      return 'rain';
    case 'THUNDERSTORM':
      return 'storm';
    default:
      return isDay ? 'cloudy' : 'cloudy_night';
  }
}

const itemIsDay = (item) => {
  if (item?.isDay != null) return Boolean(item.isDay);
  const h = new Date(item.time).getHours();
  return h >= 6 && h < 18;
};

const degToCompass = (deg) => {
  if (deg == null || Number.isNaN(Number(deg))) return null;
  return WIND_DIRS[Math.round(((Number(deg) % 360) + 360) % 360 / 45) % 8];
};

const toKmh = (ms) => (ms == null ? null : ms * 3.6);
const toKm = (m) => (m == null ? null : Math.round((m / 1000) * 10) / 10);
const rainChance = (p) => (p == null ? null : Math.round(p * 100));

const parseLocalDate = (isoDate) => {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const dayDiff = (date) => {
  const today = new Date();
  const a = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((date - a) / 86400000);
};

function toHourlyItem(h) {
  const isDay = itemIsDay(h);
  const d = new Date(h.time);
  return {
    time: d,
    label: `${String(d.getHours()).padStart(2, '0')}:00`,
    temp: h.temperature == null ? null : Math.round(h.temperature),
    rainChance: rainChance(h.precipitationProbability),
    precipitation: h.precipitationMm,
    cloudCover: h.cloudCover,
    humidity: h.humidity,
    windSpeed: toKmh(h.windSpeed),
    condition: conditionKey(h.condition?.code, isDay),
  };
}

function toCurrent(items) {
  if (!items.length) return null;
  const now = items.find((h) => h.isCurrent) || items[0];
  const isDay = itemIsDay(now);
  return {
    observedAt: new Date(now.time),
    current: {
      temp: now.temperature == null ? null : Math.round(now.temperature),
      feelsLike: now.feelsLike == null ? null : Math.round(now.feelsLike),
      condition: conditionKey(now.condition?.code, isDay),
      humidity: now.humidity,
      windSpeed: toKmh(now.windSpeed),
      windDirection: degToCompass(now.windDirection),
      windDegrees: now.windDirection,
      pressure: now.pressure,
      uvIndex: now.uvIndex,
      visibility: toKm(now.visibility),
      rainChance: rainChance(now.precipitationProbability),
      precipitation: now.precipitationMm,
      cloudCover: now.cloudCover,
    },
  };
}

function toDailyItem(d) {
  const date = parseLocalDate(d.date);
  return {
    date,
    dayOffset: dayDiff(date),
    dateLabel: `${date.getDate()}/${date.getMonth() + 1}`,
    min: d.tempMin,
    max: d.tempMax,
    rainChance: rainChance(d.precipitationProbability),
    humidity: d.humidityAvg,
    windSpeed: toKmh(d.windSpeedAvg),
    condition: conditionKey(d.condition?.code, true),
    confidence: confidenceLevel(d.confidence),
  };
}

/** model chưa cung cấp độ tin cậy (null) -> coi như trung bình. */
function confidenceLevel(c) {
  if (c == null) return 'MEDIUM';
  if (c >= 0.7) return 'HIGH';
  if (c >= 0.4) return 'MEDIUM';
  return 'LOW';
}

/** Gộp 3 response hourly/daily/compare thành `weather` cho các component. */
export function buildWeather(hourly, daily, compare) {
  const items = hourly?.items ?? [];
  const current = toCurrent(items);
  return {
    source: hourly?.source,
    generatedAt: hourly?.generatedAt,
    warnings: hourly?.meta?.warnings ?? [],
    observedAt: current?.observedAt ?? null,
    current: current?.current ?? null,
    hourly: items.map(toHourlyItem),
    daily: (daily?.items ?? []).map(toDailyItem),
    dailyMeta: daily?.meta ?? null,
    compare: {
      available: compare?.available ?? false,
      todayBasis: compare?.todayBasis ?? null,
      stationDistanceKm: compare?.stationDistanceKm ?? null,
      yesterdayDate: compare?.yesterdayDate ?? null,
      todayDate: compare?.todayDate ?? null,
      metrics: compare?.metrics ?? [],
      warnings: compare?.meta?.warnings ?? [],
    },
  };
}
