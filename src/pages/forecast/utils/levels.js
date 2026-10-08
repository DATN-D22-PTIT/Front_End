import {
  AQI_LEVELS,
  HUMIDITY_LEVELS,
  PRESSURE_TREND,
  PRESSURE_TRENDS,
  RAIN_LEVELS,
  RAIN_POSSIBLE,
  SEA_STATES,
  SOIL_MOISTURE_LEVELS,
  THUNDER_NOTABLE_FROM,
  THUNDER_RISK_LEVELS,
  UV_LEVELS,
  VISIBILITY_LEVELS,
  VPD_LEVELS,
} from '../constants/levels';

const isNum = (v) => v != null && v !== '' && Number.isFinite(Number(v));

/** Mức cuối cùng có min <= value (danh sách xếp tăng dần theo min). */
const levelFor = (levels, value) => levels.reduce((found, level) => (value >= level.min ? level : found), levels[0]);

/** Mức UV theo WHO của một chỉ số UV (làm tròn như bản tin UV); null nếu thiếu số liệu. */
export function uvLevelOf(uv) {
  if (!isNum(uv)) return null;
  return levelFor(UV_LEVELS, Math.round(Number(uv)));
}

/**
 * Mức chất lượng không khí: ưu tiên mã `code` backend trả (GOOD, MODERATE...), không có thì tính theo
 * mốc US AQI; null nếu thiếu cả hai.
 */
export function aqiLevelOf(aqi, code) {
  const byCode = code ? AQI_LEVELS.find((level) => level.key === code) : null;
  if (byCode) return byCode;
  if (!isNum(aqi)) return null;
  return levelFor(AQI_LEVELS, Math.round(Number(aqi)));
}

/**
 * Vị trí 0..1 của AQI trên đồng hồ chia đều theo mức (mỗi mức một ô bằng nhau, nội suy trong ô).
 */
export function aqiGaugePosition(aqi, level) {
  if (!isNum(aqi) || !level) return 0;
  const index = AQI_LEVELS.indexOf(level);
  const span = level.max - level.min + 1;
  const within = Math.min(1, Math.max(0, (Number(aqi) - level.min) / span));
  return (Math.max(0, index) + within) / AQI_LEVELS.length;
}

/** Khoảng giá trị của một mức để hiện trên chú giải, vd. '0–2', '11+'. */
export function levelRange(levels, index) {
  const level = levels[index];
  const next = levels[index + 1];
  return next ? `${level.min}–${next.min - 1}` : `${level.min}+`;
}

/**
 * Cường độ mưa giờ hiện tại theo lượng mưa (mm/h); chưa mưa mà khả năng mưa (%) đủ cao thì là "có thể có mưa".
 * null nếu thiếu cả hai số liệu.
 */
export function rainLevelOf(precipitation, rainChance) {
  if (isNum(precipitation) && Number(precipitation) >= RAIN_LEVELS[1].min) return levelFor(RAIN_LEVELS, Number(precipitation));
  if (isNum(rainChance) && Number(rainChance) >= RAIN_POSSIBLE.minChance) return RAIN_POSSIBLE;
  return isNum(precipitation) || isNum(rainChance) ? RAIN_LEVELS[0] : null;
}

/** Mức tầm nhìn xa (km); null nếu thiếu số liệu. */
export const visibilityLevelOf = (km) => (isNum(km) ? levelFor(VISIBILITY_LEVELS, Number(km)) : null);

/** Mức độ ẩm tương đối (%); null nếu thiếu số liệu. */
export const humidityLevelOf = (pct) => (isNum(pct) ? levelFor(HUMIDITY_LEVELS, Number(pct)) : null);

/**
 * Xu hướng khí áp từ giờ hiện tại tới PRESSURE_TREND.hours giờ sau trong chuỗi theo giờ:
 * { key, labelKey, delta } (delta = chênh lệch hPa, dương là tăng); null nếu thiếu số liệu.
 */
export function pressureTrendOf(hourly) {
  const list = hourly ?? [];
  const now = Math.max(0, list.findIndex((h) => h.isCurrent));
  const from = list[now]?.pressure;
  const to = list[now + PRESSURE_TREND.hours]?.pressure;
  if (!isNum(from) || !isNum(to)) return null;
  const delta = Number(to) - Number(from);
  if (Math.abs(delta) < PRESSURE_TREND.steadyHpa) return { ...PRESSURE_TRENDS.STEADY, delta };
  return { ...(delta > 0 ? PRESSURE_TRENDS.RISING : PRESSURE_TRENDS.FALLING), delta };
}

/** Mức nguy cơ dông theo mã backend (NONE..VERY_HIGH); null nếu thiếu / mã lạ. */
export const thunderLevelOf = (key) => (key ? THUNDER_RISK_LEVELS.find((level) => level.key === key) ?? null : null);

/** Mức nguy cơ dông đáng chú ý (từ THUNDER_NOTABLE_FROM trở lên) để gắn biểu tượng / huy hiệu; còn lại null. */
export function notableThunderOf(key) {
  const level = thunderLevelOf(key);
  const from = THUNDER_RISK_LEVELS.findIndex((l) => l.key === THUNDER_NOTABLE_FROM);
  return level && THUNDER_RISK_LEVELS.indexOf(level) >= from ? level : null;
}

/** Trạng thái biển: ưu tiên mã `code` backend trả, không có thì xếp theo độ cao sóng (m); null nếu thiếu cả hai. */
export function seaStateOf(code, waveHeight) {
  const byCode = code ? SEA_STATES.find((level) => level.key === code) : null;
  if (byCode) return byCode;
  return isNum(waveHeight) ? levelFor(SEA_STATES, Number(waveHeight)) : null;
}

/** Mức VPD (kPa); null nếu thiếu số liệu. */
export const vpdLevelOf = (kpa) => (isNum(kpa) ? levelFor(VPD_LEVELS, Number(kpa)) : null);

/** Mức độ ẩm đất lớp mặt (% thể tích); null nếu thiếu số liệu. */
export const soilMoistureLevelOf = (pct) => (isNum(pct) ? levelFor(SOIL_MOISTURE_LEVELS, Number(pct)) : null);
