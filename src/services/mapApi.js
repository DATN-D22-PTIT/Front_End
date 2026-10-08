import { axiosClient } from '@/services/axiosClient';
import { ENV } from '@/config/env';

/**
 * API bản đồ của service1 (/api/v1/map/**).
 * Các endpoint JSON bọc trong ApiResponse {success, message, data}; riêng style.json và GeoJSON ranh giới
 * trả JSON thô để đưa thẳng vào thư viện bản đồ.
 */
const unwrap = (res) => res.data?.data;

/** Đổi đường dẫn tương đối của gateway (vd. /api/v1/map/style.json) thành URL tuyệt đối cho MapLibre. */
export function resolveApiUrl(path) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  const base = /^https?:\/\//i.test(ENV.API_BASE_URL) ? new URL(ENV.API_BASE_URL).origin : window.location.origin;
  return new URL(path, base).toString();
}

// Ranh giới ít thay đổi: giữ trong bộ nhớ suốt phiên, lỗi thì cho phép gọi lại.
const memo = new Map();
function once(key, factory) {
  if (!memo.has(key)) {
    memo.set(
      key,
      factory().catch((err) => {
        memo.delete(key);
        throw err;
      }),
    );
  }
  return memo.get(key);
}

export const mapApi = {
  /** Cache theo ngôn ngữ: backend trả tên lớp/chú giải theo Accept-Language. */
  getConfig(language = '') {
    return once(`config:${language}`, () => axiosClient.get('/map/config', { timeout: 8000 }).then(unwrap));
  },

  /** GeoJSON 34 tỉnh/thành (properties: code, name, unitType, areaKm2, population, headquarters, mergedFrom, region, centroid). */
  getProvinceBoundaries() {
    return once('provinces', () => axiosClient.get('/map/boundaries/provinces', { timeout: 10000 }).then((res) => res.data));
  },

  /** GeoJSON xã/phường/đặc khu của một tỉnh. */
  getCommuneBoundaries(provinceCode) {
    return once(`communes:${provinceCode}`, () =>
      axiosClient.get(`/map/boundaries/provinces/${provinceCode}/communes`, { timeout: 20000 }).then((res) => res.data),
    );
  },

  /** Chi tiết một đơn vị hành chính (không kèm hình học). */
  getUnit(code) {
    return axiosClient.get(`/map/boundaries/${code}`).then(unwrap);
  },

  /**
   * Giá trị một lớp dữ liệu theo tỉnh hoặc theo xã của một tỉnh. time: giờ dự báo ISO trong 48 giờ tới (bỏ trống = hiện tại);
   * response có thêm `time` = giờ đang hiển thị.
   */
  getLayerWeather({ layer, level = 'province', province, time, signal }) {
    const params = { layer, level };
    if (level === 'commune') params.province = province;
    if (time) params.time = time;
    return axiosClient.get('/map/weather', { params, signal }).then(unwrap);
  },

  /**
   * Giá trị mới nhất của một lớp tại các điểm lưới thời tiết (bản đồ nhiệt UC1.5):
   * { layer, unit, metricField, observedAt, time, stale, source, points: [{ lat, lon, value, windDirection? }] }.
   * time: giờ dự báo ISO trong 48 giờ tới (bỏ trống = hiện tại).
   */
  getGridWeather({ layer, time, signal }) {
    return axiosClient.get('/map/weather/grid', { params: time ? { layer, time } : { layer }, signal }).then(unwrap);
  },

  /** Các giờ dự báo có sẵn cho lớp bản đồ (thanh thời gian 48 giờ): { issuedAt, current, times: [ISO...] }. */
  getWeatherTimes({ signal } = {}) {
    return axiosClient.get('/map/weather/times', { signal }).then(unwrap);
  },

  /** Toàn bộ chỉ số hiện tại của 34 tỉnh (dùng cho popup). */
  getAllWeather({ signal } = {}) {
    return axiosClient.get('/map/weather/all', { params: { level: 'province' }, signal }).then(unwrap);
  },

  /**
   * Cảnh báo đang hiệu lực của 34 tỉnh trong khung dự báo (mặc định 48 giờ), xếp theo mức độ giảm dần rồi thời điểm bắt đầu:
   * { issuedAt, horizonHours, items: [{ regionCode, regionName, type, level, from, to, peakValue, unit, title }] }.
   */
  getAdvisories({ signal } = {}) {
    return axiosClient.get('/map/advisories', { signal }).then(unwrap);
  },

  /**
   * Cảnh báo + khả năng mưa giờ đi làm của một tỉnh:
   * { regionCode, regionName, issuedAt, items, commute: [{ day, date, start, end, maxPrecipitationProbability,
   * precipitationSum, verdict, message }] }.
   * commute: [{ start: 'HH:mm', end: 'HH:mm' }] hoặc chuỗi '07:00-09:00,17:00-19:00'; bỏ trống thì backend dùng khung mặc định.
   */
  getRegionAdvisory(code, commute, { signal } = {}) {
    const param = Array.isArray(commute) ? commute.map((w) => `${w.start}-${w.end}`).join(',') : commute;
    return axiosClient
      .get(`/map/advisories/${encodeURIComponent(code)}`, { params: param ? { commute: param } : undefined, signal })
      .then(unwrap);
  },

  /**
   * Chất lượng không khí của một tỉnh (Open-Meteo / CAMS, tại điểm tâm tỉnh), public:
   * { regionCode, regionName, generatedAt, source,
   *   current: { time, aqi, level, levelLabel, dominantPollutant, pm25, pm10, o3, no2, so2, co, dust },
   *   hourly: [{ time, aqi, level, pm25, pm10, o3 }] } - nồng độ µg/m³, aqi theo thang US AQI.
   */
  getAirQuality(regionCode, { hours = 24, signal } = {}) {
    return axiosClient
      .get(`/map/air-quality/${encodeURIComponent(regionCode)}`, { params: { hours }, signal })
      .then(unwrap);
  },

  /**
   * Trạng thái biển hiện tại tại các điểm ngoài khơi (mỗi tỉnh ven biển một điểm COAST) và điểm biển (SEA, gồm Hoàng Sa,
   * Trường Sa), Open-Meteo Marine:
   * { generatedAt, source, points: [{ id, name, provinceCode, kind, lat, lon, time, waveHeight, waveDirection, wavePeriod,
   *   windWaveHeight, swellWaveHeight, swellWaveDirection, swellWavePeriod, seaSurfaceTemperature, currentVelocity,
   *   currentDirection, seaLevel, seaState, warning }] } - sóng m, chu kỳ s, °C, dòng chảy m/s, mực nước m.
   */
  getMarinePoints({ signal } = {}) {
    return axiosClient.get('/map/marine', { signal }).then(unwrap);
  },

  /** Chuỗi theo giờ + theo ngày của một điểm biển: { point, hourly: [...], daily: [{ date, waveHeightMax, ... }] }. */
  getMarinePoint(id, hours = 72, { signal } = {}) {
    return axiosClient.get(`/map/marine/${encodeURIComponent(id)}`, { params: { hours }, signal }).then(unwrap);
  },

  /** Điểm biển (COAST) của một tỉnh ven biển, cùng dạng getMarinePoint; tỉnh không giáp biển -> null. */
  getMarineNearest(province, { signal } = {}) {
    return axiosClient.get('/map/marine/nearest', { params: { province }, signal }).then(unwrap);
  },

  /**
   * Bão / áp thấp nhiệt đới (GDACS) đang hoạt động hoặc vừa kết thúc trong `days` ngày ở Biển Đông và Tây Bắc Thái Bình
   * Dương: { generatedAt, source, storms: [{ id, name, alertLevel, active, category, maxWindKmh, affectsVietnam,
   * nearestDistanceKm, startedAt, updatedAt, position, track: [{ time, lat, lon, windKmh, category, forecast }], cone }] }.
   */
  getStorms(days, { signal } = {}) {
    return axiosClient.get('/map/storms', { params: days ? { days } : undefined, signal }).then(unwrap);
  },

  getStorm(id, { signal } = {}) {
    return axiosClient.get(`/map/storms/${encodeURIComponent(id)}`, { signal }).then(unwrap);
  },

  /**
   * Trạm lưu lượng sông (GloFAS qua Open-Meteo Flood), mức so với khí hậu 3 năm gần nhất:
   * { generatedAt, source, stations: [{ id, name, river, provinceCode, lat, lon, today: { date, discharge }, level,
   *   peak: { date, discharge, level }, thresholds: { p50, p90, p98 } }] } - lưu lượng m³/s.
   */
  getFloodStations({ signal } = {}) {
    return axiosClient.get('/map/floods', { signal }).then(unwrap);
  },

  /** Chuỗi lưu lượng theo ngày của một trạm: { station, daily: [{ date, discharge, dischargeMax, dischargeMin, forecast }] }. */
  getFloodStation(id, days = 30, { signal } = {}) {
    return axiosClient.get(`/map/floods/${encodeURIComponent(id)}`, { params: { days }, signal }).then(unwrap);
  },
};
