import { cloudBaseHeight, dewPoint } from '@/utils/meteo';

/**
 * Chuyển dữ liệu API service2 (Module 2) sang cấu trúc `weather` mà các component
 * CurrentHero / HourlyTab / DailyTab / CompareTab và các thẻ Mặt trời & Mặt trăng, Nông nghiệp đang dùng.
 *
 * Quy ước đơn vị backend: nhiệt độ °C, gió m/s, tầm nhìn m, xác suất mưa 0–1, thời lượng (nắng, độ dài ngày) giây,
 * độ ẩm đất m³/m³, độ sáng trăng 0–1.
 * UI dùng: gió km/h (formatWind nhận km/h), tầm nhìn km, khả năng mưa %, giờ nắng trong giờ = phút, độ dài ngày /
 * giờ nắng cả ngày = giờ, độ ẩm đất % thể tích, độ sáng trăng %.
 * Hướng gió: windDirection = mã 8 hướng ('N'..'NW', dịch qua windDirectionText), windDegrees = độ gốc (hướng gió thổi từ).
 * Trường API thiếu (backend cũ / chưa có số liệu) -> null, không thay bằng 0.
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

/** Số hữu hạn hoặc null (null / '' / NaN = thiếu số liệu). */
const num = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));

const degToCompass = (deg) => {
  const d = num(deg);
  if (d == null) return null;
  return WIND_DIRS[Math.round((((d % 360) + 360) % 360) / 45) % 8];
};

const scale = (v, k) => (num(v) == null ? null : num(v) * k);
const toKmh = (ms) => scale(ms, 3.6);
const toKm = (m) => (num(m) == null ? null : Math.round((num(m) / 1000) * 10) / 10);
const toPct = (fraction) => scale(fraction, 100);
const rainChance = (p) => (num(p) == null ? null : Math.round(num(p) * 100));
const roundOrNull = (v) => (num(v) == null ? null : Math.round(num(v)));
const toMinutes = (sec) => scale(sec, 1 / 60);
const toHours = (sec) => scale(sec, 1 / 3600);

/** Chuỗi ISO (có offset) -> Date; thiếu / sai -> null. */
const toInstant = (iso) => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
};

const parseLocalDate = (isoDate) => {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const dayDiff = (date) => {
  const today = new Date();
  const a = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((date - a) / 86400000);
};

/** Mọi chỉ số của một giờ (dùng cho dải thẻ giờ, biểu đồ, chi tiết giờ và thẻ hiện tại). */
function toHourlyItem(h) {
  const isDay = itemIsDay(h);
  const d = new Date(h.time);
  // Điểm sương: backend chưa trả thì tính theo Magnus từ nhiệt độ + độ ẩm (°C, chưa làm tròn).
  const dew = num(h.dewPoint) ?? dewPoint(h.temperature, h.humidity);
  return {
    time: d,
    label: `${String(d.getHours()).padStart(2, '0')}:00`,
    isDay,
    isCurrent: Boolean(h.isCurrent),
    condition: conditionKey(h.condition?.code, isDay),
    weatherCode: h.condition?.code ?? null,
    // Nhiệt & ẩm
    temp: roundOrNull(h.temperature),
    feelsLike: roundOrNull(h.feelsLike),
    humidity: num(h.humidity),
    dewPoint: dew,
    wetBulb: num(h.wetBulb),
    // Mưa: precipitation = tổng (mm); rain = mưa dầm / mưa diện rộng, showers = mưa rào (mm); snowfall cm.
    rainChance: rainChance(h.precipitationProbability),
    precipitation: num(h.precipitationMm),
    rain: num(h.rainMm),
    showers: num(h.showersMm),
    snowfall: num(h.snowfallCm),
    // Gió (km/h)
    windSpeed: toKmh(h.windSpeed),
    windDirection: degToCompass(h.windDirection),
    windDegrees: num(h.windDirection),
    windGusts: toKmh(h.windGusts),
    windSpeed100m: toKmh(h.windSpeed100m),
    windDirection100m: degToCompass(h.windDirection100m),
    windDegrees100m: num(h.windDirection100m),
    // Mây & tầm nhìn (%, m, km)
    cloudCover: num(h.cloudCover),
    cloudLow: num(h.cloudCoverLow),
    cloudMid: num(h.cloudCoverMid),
    cloudHigh: num(h.cloudCoverHigh),
    cloudBase: num(h.cloudBase) ?? cloudBaseHeight(h.temperature, dew),
    visibility: toKm(h.visibility),
    // Áp suất & khí quyển: pressure = áp suất mực biển (MSL), surfacePressure = áp suất mặt đất (hPa)
    pressure: num(h.pressure),
    surfacePressure: num(h.surfacePressure),
    freezingLevel: num(h.freezingLevelHeight),
    boundaryLayer: num(h.boundaryLayerHeight),
    precipitableWater: num(h.precipitableWater),
    // Dông sét
    cape: num(h.cape),
    liftedIndex: num(h.liftedIndex),
    cin: num(h.convectiveInhibition),
    // Bức xạ & UV: sunshine = số phút nắng trong giờ; bức xạ W/m²
    uvIndex: num(h.uvIndex),
    uvIndexClearSky: num(h.uvIndexClearSky),
    sunshine: toMinutes(h.sunshineDuration),
    shortwave: num(h.shortwaveRadiation),
    direct: num(h.directRadiation),
    diffuse: num(h.diffuseRadiation),
    // Nông nghiệp: et0 mm, vpd kPa, nhiệt độ đất °C, độ ẩm đất % thể tích (0-1 cm, 1-3 cm)
    et0: num(h.et0),
    vpd: num(h.vapourPressureDeficit),
    soilTemp: num(h.soilTemperature),
    soilMoisture: toPct(h.soilMoisture),
    soilMoistureDeep: toPct(h.soilMoistureDeep),
  };
}

function toCurrent(items) {
  if (!items.length) return null;
  const now = items.find((h) => h.isCurrent) || items[0];
  const { time, label, ...current } = toHourlyItem(now);
  return { observedAt: time, current };
}

/**
 * Mặt trăng lúc 12:00 địa phương: phase 0..1 (0 trăng mới, 0,5 trăng tròn), illumination %, key pha; moonrise / moonset:
 * giờ trăng mọc / lặn trong ngày (Date, null nếu hôm đó không mọc / không lặn).
 */
const toMoon = (m) => {
  if (!m || num(m.phase) == null) return null;
  return {
    phase: num(m.phase),
    illumination: toPct(m.illumination),
    key: m.key ?? null,
    moonrise: toInstant(m.moonrise),
    moonset: toInstant(m.moonset),
  };
};

function toDailyItem(d) {
  const date = parseLocalDate(d.date);
  return {
    date,
    dayOffset: dayDiff(date),
    dateLabel: `${date.getDate()}/${date.getMonth() + 1}`,
    condition: conditionKey(d.condition?.code, true),
    // Nhiệt độ (°C)
    min: num(d.tempMin),
    max: num(d.tempMax),
    mean: num(d.tempMean),
    feelsMax: num(d.feelsLikeMax),
    feelsMin: num(d.feelsLikeMin),
    dewPointMean: num(d.dewPointMean),
    // Ẩm (%)
    humidity: num(d.humidityAvg),
    humidityMin: num(d.humidityMin),
    humidityMax: num(d.humidityMax),
    // Mưa (mm, cm tuyết, giờ có mưa)
    rainChance: rainChance(d.precipitationProbability),
    precipitationSum: num(d.precipitationSum),
    rainSum: num(d.rainSum),
    showersSum: num(d.showersSum),
    snowfallSum: num(d.snowfallSum),
    precipitationHours: num(d.precipitationHours),
    // Gió (km/h): windSpeed = trung bình các giờ trong ngày, windSpeedMax / windGustsMax = lớn nhất
    windSpeed: toKmh(d.windSpeedAvg),
    windSpeedMax: toKmh(d.windSpeedMax),
    windGustsMax: toKmh(d.windGustsMax),
    windDirection: degToCompass(d.windDirectionDominant),
    windDegrees: num(d.windDirectionDominant),
    // Mây, tầm nhìn, áp suất (MSL)
    cloudCoverMean: num(d.cloudCoverMean),
    visibilityMin: toKm(d.visibilityMin),
    pressureMean: num(d.pressureMean),
    pressureMin: num(d.pressureMin),
    // Mặt trời, bức xạ, UV: daylight / sunshine tính bằng giờ, shortwaveSum MJ/m²
    sunrise: toInstant(d.sunrise),
    sunset: toInstant(d.sunset),
    daylight: toHours(d.daylightDuration),
    sunshine: toHours(d.sunshineDuration),
    shortwaveSum: num(d.shortwaveRadiationSum),
    uvIndexMax: num(d.uvIndexMax),
    uvIndexClearSkyMax: num(d.uvIndexClearSkyMax),
    // Dông sét, nông nghiệp
    capeMax: num(d.capeMax),
    et0Sum: num(d.et0Sum),
    moon: toMoon(d.moon),
  };
}

/** Date -> 'yyyy-MM-dd' theo giờ máy (tham số date của API). */
export const toDateParam = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** Các giờ thuộc đúng ngày dateParam trong response /forecast/hourly (hôm nay API trả lấn sang sáng hôm sau). Nhiệt độ giữ số lẻ để vẽ đường. */
export const buildDayHours = (hourly, dateParam) =>
  (hourly?.items ?? [])
    .map((h) => ({ ...toHourlyItem(h), temp: num(h.temperature), feelsLike: num(h.feelsLike) }))
   .filter((h) => toDateParam(h.time) === dateParam);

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
