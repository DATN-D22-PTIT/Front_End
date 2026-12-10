import { axiosClient } from '@/services/axiosClient';

/**
 * API mô phỏng what-if (Module 3, simulation-service qua gateway `/simulation/**`, vai trò RESEARCHER hoặc ADMIN).
 * Model AI mô phỏng (GET /data/models) và xuất Excel (/data/exports) dùng chung dataApi của trang Dữ liệu & AI.
 * Mọi thời điểm là ISO-8601 UTC; danh sách phân trang trả `{ items, page, size, total }` (page từ 0).
 * Lỗi được ném ra cho nơi gọi (getErrorMessage).
 */
const SIM = '/simulation';

const unwrap = (res) => res.data?.data;
const enc = encodeURIComponent;
const scenarioPath = (id) => `${SIM}/scenarios/${enc(id)}`;
const sessionPath = (id) => `${SIM}/sessions/${enc(id)}`;

export const simulationApi = {
  /** [{ key, unit, kind: 'DELTA' | 'PERCENT', min, max, step, defaultValue }] - khoảng điều chỉnh của từng tham số. */
  params: (_params, { signal } = {}) => axiosClient.get(`${SIM}/params`, { signal }).then(unwrap),

  /** { maxHours, maxPastDays, maxFutureDays, maxRegions } */
  limits: (_params, { signal } = {}) => axiosClient.get(`${SIM}/limits`, { signal }).then(unwrap),

  /** Vùng khí hậu (UC3.2): [{ code, name, description, regionCodes }] */
  zones: (_params, { signal } = {}) => axiosClient.get(`${SIM}/zones`, { signal }).then(unwrap),

  /**
   * Đợt thời tiết có thật mô phỏng được: { strength: { min, max }, items: [{ id, type: 'COLD_SURGE', start, end, hours }] }.
   * Máy chủ AI không sẵn sàng → 503 simulation.engine.unavailable.
   */
  events: (_params, { signal } = {}) => axiosClient.get(`${SIM}/events`, { signal }).then(unwrap),

  /** Chạy một đợt: { strength (1 = như thật), name?, modelVersionId?, note? } → phiên QUEUED (202). */
  runEvent: (id, payload) => axiosClient.post(`${SIM}/events/${enc(id)}/runs`, payload).then(unwrap),

  /**
   * Số liệu nền theo giờ: { regionCodes: [...], start: ISO, hours } →
   * [{ regionCode, regionName, hours: [{ time, source, temp, humidity, precipitation, windSpeed, pressure, cloudCover }] }]
   */
  baseline: ({ regionCodes, start, hours }, { signal } = {}) =>
    axiosClient.get(`${SIM}/baseline`, { params: { regionCodes: regionCodes.join(','), start, hours }, signal }).then(unwrap),

  /**
   * Chạy được mô phỏng không: { available, reason: null | 'NO_MODEL' | 'ENGINE_DOWN' | 'MODEL_NOT_LOADED',
   * model: { id, name, version } | null, engineReachable }. modelVersionId bỏ trống = model DEPLOYED mục đích SIMULATION.
   */
  availability: ({ modelVersionId } = {}, { signal } = {}) =>
    axiosClient.get(`${SIM}/availability`, { params: { modelVersionId: modelVersionId || undefined }, signal }).then(unwrap),

  /** params: { page, size, all } → { items: [scenario], page, size, total } (all=true chỉ ADMIN). */
  listScenarios: (params, { signal } = {}) => axiosClient.get(`${SIM}/scenarios`, { params, signal }).then(unwrap),

  getScenario: (id, { signal } = {}) => axiosClient.get(scenarioPath(id), { signal }).then(unwrap),

  /**
   * payload: { name, description?, area: { type, regionCode?, zoneCode?, customAreas?: [{ name?, polygon, adjustedParams? }] },
   * period: { start, hours }, adjustedParams: { temperature?, humidity?, precipitation?, windSpeed?, pressure?, cloudCover? } }
   * → kịch bản (kèm regionCodes đã xác định phía server).
   */
  createScenario: (payload) => axiosClient.post(`${SIM}/scenarios`, payload).then(unwrap),

  updateScenario: (id, payload) => axiosClient.put(scenarioPath(id), payload).then(unwrap),

  /** Xóa kèm các phiên, kết quả, đánh giá của kịch bản. */
  deleteScenario: (id) => axiosClient.delete(scenarioPath(id)).then(unwrap),

  /**
   * Chạy kịch bản: { modelVersionId?, note? } → phiên QUEUED (202). Chưa có model → 409 simulation.model.unavailable;
   * máy chủ AI không sẵn sàng → 503 simulation.engine.unavailable.
   */
  runScenario: (id, payload = {}) => axiosClient.post(`${scenarioPath(id)}/runs`, payload).then(unwrap),

  /**
   * params: { scenarioId, status, page, size, all } → { items: [{ id, scenarioId, scenarioName, modelVersionId, modelName,
   * modelVersion, status, progress, forecastHours, note, createdAt, startedAt, finishedAt, errorMessage, hasEvaluation }], ... }
   */
  listSessions: (params, { signal } = {}) => axiosClient.get(`${SIM}/sessions`, { params, signal }).then(unwrap),

  getSession: (id, { signal } = {}) => axiosClient.get(sessionPath(id), { signal }).then(unwrap),

  updateSessionNote: (id, note) => axiosClient.put(`${sessionPath(id)}/note`, { note }).then(unwrap),

  deleteSession: (id) => axiosClient.delete(sessionPath(id)).then(unwrap),

  /** Các giờ có kết quả: [ISO, ...] */
  timeline: (id, { signal } = {}) => axiosClient.get(`${sessionPath(id)}/timeline`, { signal }).then(unwrap),

  /** Kết quả một giờ: [{ regionCode, regionName, baseline: { temp, ... }, predicted: { temp, ... } }] */
  results: ({ id, time }, { signal } = {}) =>
    axiosClient.get(`${sessionPath(id)}/results`, { params: { time }, signal }).then(unwrap),

  /** Chuỗi theo giờ của một tỉnh: { regionCode, regionName, hours: [{ time, baseline, predicted }] } */
  regionResults: ({ id, regionCode }, { signal } = {}) =>
    axiosClient.get(`${sessionPath(id)}/results/${enc(regionCode)}`, { signal }).then(unwrap),

  /**
   * Rét hại theo ngày → { thresholdCelsius, days: [{ date, baselineCount, predictedCount, regions: [{ regionCode, regionName,
   * baselineMean, predictedMean, baselineSevere, predictedSevere }] }] }.
   */
  severeCold: (id, { signal } = {}) => axiosClient.get(`${sessionPath(id)}/severe-cold`, { signal }).then(unwrap),

  /**
   * So sánh với số liệu thực đo (UC3.5) → { coverage: { hoursEvaluated, hoursTotal, regions },
   * metrics: [{ metricType, mae, rmse, bias, n }], byRegion: [{ regionCode, regionName, metrics: [...] }] }.
   * Chưa có giờ thực đo nào → 409 simulation.evaluation.no_observations.
   */
  evaluate: (id) => axiosClient.post(`${sessionPath(id)}/evaluation`).then(unwrap),

  /** Kết quả đánh giá đã lưu (404 nếu chưa đánh giá). */
  getEvaluation: (id, { signal } = {}) => axiosClient.get(`${sessionPath(id)}/evaluation`, { signal }).then(unwrap),
};
