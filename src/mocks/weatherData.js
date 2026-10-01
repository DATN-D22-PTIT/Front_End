/**
 * Dữ liệu thời tiết GIẢ LẬP cho 34 tỉnh/thành, dùng khi chưa có service dự báo thật.
 * Sinh theo mã tỉnh làm seed nên mỗi tỉnh luôn cho cùng bộ số liệu trong một ngày.
 * Cấu trúc trả về giống dữ liệu API sau này để thay thế không phải sửa component.
 */

/** Trạng thái thời tiết; nhãn hiển thị theo khóa labelKey (dịch lúc render). */
export const CONDITIONS = {
  sunny: { labelKey: 'weather:conditions.sunny' },
  partly: { labelKey: 'weather:conditions.partly' },
  cloudy: { labelKey: 'weather:conditions.cloudy' },
  rain: { labelKey: 'weather:conditions.rain' },
  storm: { labelKey: 'weather:conditions.storm' },
  clear_night: { labelKey: 'weather:conditions.clear_night' },
  cloudy_night: { labelKey: 'weather:conditions.cloudy_night' },
};

// Vùng núi / cao nguyên mát hơn.
const HIGHLAND_OFFSET = {
  '12': -5, '15': -4, '11': -3, '14': -3, '04': -3, '08': -2, '20': -2,
  '52': -3, '66': -2, '68': -5,
};

// Mã hướng gió, nhãn trong weather:windDirections.*
const WIND_DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

function rng(seed) {
  let s = seed % 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

const round1 = (v) => Math.round(v * 10) / 10;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

function conditionFor(hour, rainChance, cloud) {
  const night = hour < 6 || hour >= 18;
  if (rainChance >= 75) return 'storm';
  if (rainChance >= 55) return 'rain';
  if (night) return cloud > 60 ? 'cloudy_night' : 'clear_night';
  if (cloud > 70) return 'cloudy';
  return cloud > 35 ? 'partly' : 'sunny';
}

function hourlySeries(r, baseTemp, start, hours) {
  return Array.from({ length: hours }, (_, i) => {
    const time = new Date(start.getTime() + i * 3600000);
    const h = time.getHours();
    const temp = baseTemp + 4.5 * Math.sin(((h - 9) / 24) * 2 * Math.PI) + (r() * 1.6 - 0.8);
    const cloud = Math.round(clamp(30 + r() * 70, 0, 100));
    const rainChance = Math.round(clamp(cloud - 25 + r() * 30, 0, 100));
    const precipitation = rainChance > 50 ? round1(r() * (rainChance / 10)) : 0;
    return {
      time,
      label: `${String(h).padStart(2, '0')}:00`,
      temp: Math.round(temp),
      rainChance,
      precipitation,
      cloudCover: cloud,
      humidity: Math.round(clamp(62 + rainChance / 4 + r() * 10, 40, 100)),
      windSpeed: Math.round(6 + r() * 16),
      condition: conditionFor(h, rainChance, cloud),
    };
  });
}

const cache = new Map();

/** province: { code, name, region, lat, lon } */
export function getProvinceWeather(province) {
  const today = new Date();
  const key = `${province.code}-${today.toDateString()}`;
  if (cache.has(key)) return cache.get(key);

  const daySeed = today.getFullYear() * 400 + today.getMonth() * 32 + today.getDate();
  const r = rng(Number(province.code) * 97 + daySeed);
  const baseTemp = 27 + (23 - province.lat) * 0.35 + (HIGHLAND_OFFSET[province.code] || 0);

  const hourStart = new Date(today);
  hourStart.setMinutes(0, 0, 0);
  const yesterdayStart = new Date(hourStart);
  yesterdayStart.setHours(0);
  yesterdayStart.setDate(yesterdayStart.getDate() - 1);
  const todayStart = new Date(yesterdayStart);
  todayStart.setDate(todayStart.getDate() + 1);

  const hourly = hourlySeries(r, baseTemp, hourStart, 24);
  const todayHourly = hourlySeries(rng(Number(province.code) * 31 + daySeed), baseTemp, todayStart, 24);
  const yesterdayHourly = hourlySeries(rng(Number(province.code) * 31 + daySeed - 1), baseTemp - 0.8, yesterdayStart, 24);
  const now = hourly[0];

  const daily = Array.from({ length: 10 }, (_, i) => {
    const d = new Date(todayStart);
    d.setDate(d.getDate() + i);
    const min = Math.round(baseTemp - 5 + r() * 2.5);
    const rainChance = Math.round(r() * 100);
    return {
      date: d,
      // 0 = hôm nay, 1 = ngày mai; nhãn thứ do component định dạng theo ngôn ngữ
      dayOffset: i,
      dateLabel: `${d.getDate()}/${d.getMonth() + 1}`,
      min,
      max: min + Math.round(5 + r() * 5),
      rainChance,
      humidity: Math.round(60 + rainChance / 4 + r() * 10),
      windSpeed: Math.round(6 + r() * 14),
      condition: conditionFor(12, rainChance, 30 + rainChance / 2),
      confidence: i < 3 ? 'HIGH' : i < 6 ? (r() > 0.4 ? 'HIGH' : 'MEDIUM') : r() > 0.5 ? 'MEDIUM' : 'LOW',
    };
  });

  const summarize = (series) => ({
    temp: Math.round(series.reduce((s, h) => s + h.temp, 0) / series.length),
    tempMax: Math.max(...series.map((h) => h.temp)),
    tempMin: Math.min(...series.map((h) => h.temp)),
    humidity: Math.round(series.reduce((s, h) => s + h.humidity, 0) / series.length),
    precipitation: round1(series.reduce((s, h) => s + h.precipitation, 0)),
    windSpeed: Math.round(series.reduce((s, h) => s + h.windSpeed, 0) / series.length),
    rainChance: Math.max(...series.map((h) => h.rainChance)),
  });

  const weather = {
    province,
    observedAt: hourStart,
    current: {
      temp: now.temp,
      feelsLike: now.temp + (now.humidity > 75 ? 3 : 1),
      condition: now.condition,
      humidity: now.humidity,
      windSpeed: now.windSpeed,
      windDirection: WIND_DIRS[Math.floor(r() * WIND_DIRS.length)],
      pressure: Math.round(1004 + r() * 12),
      uvIndex: hourStart.getHours() >= 7 && hourStart.getHours() <= 16 ? Math.round(3 + r() * 8) : 0,
      visibility: Math.round(6 + r() * 4),
      rainChance: now.rainChance,
      precipitation: now.precipitation,
      cloudCover: now.cloudCover,
      aqi: Math.round(25 + r() * 130),
    },
    hourly,
    daily,
    compare: {
      yesterday: summarize(yesterdayHourly),
      today: summarize(todayHourly),
      yesterdayHourly,
      todayHourly,
    },
  };
  cache.set(key, weather);
  return weather;
}

export const CONFIDENCE = {
  HIGH: { labelKey: 'forecast:confidence.HIGH', tone: 'success' },
  MEDIUM: { labelKey: 'forecast:confidence.MEDIUM', tone: 'warning' },
  LOW: { labelKey: 'forecast:confidence.LOW', tone: 'danger' },
};

export function uvLevel(uv) {
  if (uv >= 11) return { labelKey: 'weather:uv.extreme', tone: 'danger' };
  if (uv >= 8) return { labelKey: 'weather:uv.veryHigh', tone: 'danger' };
  if (uv >= 6) return { labelKey: 'weather:uv.high', tone: 'warning' };
  if (uv >= 3) return { labelKey: 'weather:uv.moderate', tone: 'warning' };
  return { labelKey: 'weather:uv.low', tone: 'success' };
}
