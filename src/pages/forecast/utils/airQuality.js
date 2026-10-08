import { toDate } from '@/utils/weatherCode';
import { POLLUTANT_ALIASES } from '../constants/airQuality';
import { aqiLevelOf } from './levels';

/** Khóa theo giờ (số giờ kể từ epoch) để ghép dữ liệu không khí với từng giờ dự báo. */
const hourKey = (time) => {
  const d = toDate(time);
  return d ? Math.floor(d.getTime() / 3600000) : null;
};

/**
 * Mã tỉnh để lấy chất lượng không khí (service1 tính theo điểm tâm tỉnh):
 * tỉnh -> chính nó; xã -> parentId; chưa rõ cấp thì mã 2 chữ số là mã tỉnh (mã xã có 5 chữ số).
 */
export function provinceCodeOf(location) {
  if (!location?.id) return null;
  const id = String(location.id);
  if (location.level === 'PROVINCE') return id;
  if (location.parentId) return String(location.parentId);
  return /^\d{2}$/.test(id) ? id : null;
}

const toEntry = (item) => ({
  ...item,
  time: toDate(item.time),
  levelCode: item.level ?? null,
  level: aqiLevelOf(item.aqi, item.level),
});

/**
 * Chuẩn hóa response GET /map/air-quality/{regionCode}:
 * { regionCode, regionName, source, stale, generatedAt: Date, current (kèm level, dominant), hourly[], byHour: Map }.
 * level là đối tượng mức trong AQI_LEVELS (labelKey, adviceKey, color); levelLabel của backend giữ làm dự phòng.
 */
export function buildAirQuality(data) {
  if (!data) return null;
  const current = data.current
    ? {
        ...toEntry(data.current),
        dominant: POLLUTANT_ALIASES[String(data.current.dominantPollutant || '').toLowerCase()] ?? null,
      }
    : null;
  const hourly = (data.hourly ?? []).map(toEntry).filter((h) => h.time);
  const byHour = new Map(hourly.map((h) => [hourKey(h.time), h]));
  const currentKey = current?.time ? hourKey(current.time) : null;
  if (currentKey != null && !byHour.has(currentKey)) byHour.set(currentKey, current);
  return {
    regionCode: data.regionCode ?? null,
    regionName: data.regionName ?? null,
    source: data.source ?? null,
    // true = service1 trả bản lưu gần nhất vì nguồn Open-Meteo tạm thời không phản hồi.
    stale: Boolean(data.stale ?? data.meta?.stale),
    generatedAt: toDate(data.generatedAt),
    current,
    hourly,
    byHour,
  };
}

/** Dữ liệu không khí của giờ `time` (Date), null nếu không có. */
export const airAt = (airQuality, time) => airQuality?.byHour.get(hourKey(time)) ?? null;
