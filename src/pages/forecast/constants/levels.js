/**
 * Thang mức của các chỉ số thời tiết (UV, chất lượng không khí, mưa, tầm nhìn, độ ẩm, khí áp) ở trang Dự báo.
 * color: token CSS trong styles/theme.css (có giá trị sáng + tối), dùng cho SVG và biến --level-color.
 * Nhãn dịch lúc hiển thị qua labelKey.
 */

/** Chỉ số UV theo WHO (làm tròn về số nguyên rồi so với min). */
export const UV_LEVELS = [
  { key: 'LOW', min: 0, labelKey: 'weather:uv.low', color: 'var(--uv-low, #22a050)' },
  { key: 'MODERATE', min: 3, labelKey: 'weather:uv.moderate', color: 'var(--uv-moderate, #e3b505)' },
  { key: 'HIGH', min: 6, labelKey: 'weather:uv.high', color: 'var(--uv-high, #ea6a10)' },
  { key: 'VERY_HIGH', min: 8, labelKey: 'weather:uv.veryHigh', color: 'var(--uv-very-high, #a51d1d)' },
  { key: 'EXTREME', min: 11, labelKey: 'weather:uv.extreme', color: 'var(--uv-extreme, #7e22ce)' },
];

/**
 * Chất lượng không khí theo thang US AQI (cùng mốc với service1: Tốt 0-50, Trung bình 51-100, Kém 101-150,
 * Xấu 151-200, Rất xấu 201-300, Nguy hại > 300). Backend trả sẵn `level` thì ưu tiên mã đó.
 */
export const AQI_LEVELS = [
  { key: 'GOOD', min: 0, max: 50, color: 'var(--aqi-good, #22a050)' },
  { key: 'MODERATE', min: 51, max: 100, color: 'var(--aqi-moderate, #e3b505)' },
  { key: 'UNHEALTHY_SENSITIVE', min: 101, max: 150, color: 'var(--aqi-sensitive, #ea6a10)' },
  { key: 'UNHEALTHY', min: 151, max: 200, color: 'var(--aqi-unhealthy, #a51d1d)' },
  { key: 'VERY_UNHEALTHY', min: 201, max: 300, color: 'var(--aqi-very-unhealthy, #7e22ce)' },
  { key: 'HAZARDOUS', min: 301, max: 500, color: 'var(--aqi-hazardous, #6b1238)' },
].map((level) => ({
  ...level,
  labelKey: `weather:aqi.levels.${level.key}`,
  adviceKey: `forecast:airQuality.advice.${level.key}`,
}));

/**
 * Cường độ mưa theo lượng mưa trong giờ (mm/h, phân cấp WMO): mưa nhỏ < 2,5; mưa vừa 2,5-7,6; mưa to 7,6-50;
 * mưa rất to > 50.
 */
export const RAIN_LEVELS = [
  { key: 'NONE', min: 0, labelKey: 'weather:rainLevel.none' },
  { key: 'LIGHT', min: 0.1, labelKey: 'weather:rainLevel.light' },
  { key: 'MODERATE', min: 2.5, labelKey: 'weather:rainLevel.moderate' },
  { key: 'HEAVY', min: 7.6, labelKey: 'weather:rainLevel.heavy' },
  { key: 'VIOLENT', min: 50, labelKey: 'weather:rainLevel.violent' },
];

/** Giờ hiện tại chưa có mưa nhưng khả năng mưa (%) từ mốc này trở lên -> "Có thể có mưa". */
export const RAIN_POSSIBLE = { key: 'POSSIBLE', minChance: 30, labelKey: 'weather:rainLevel.possible' };

/** Tầm nhìn xa (km): < 1 sương mù; 1-4 kém (mù, khói mù); 4-10 trung bình; từ 10 trở lên tốt. */
export const VISIBILITY_LEVELS = [
  { key: 'FOG', min: 0, labelKey: 'weather:visibilityLevel.fog' },
  { key: 'POOR', min: 1, labelKey: 'weather:visibilityLevel.poor' },
  { key: 'MODERATE', min: 4, labelKey: 'weather:visibilityLevel.moderate' },
  { key: 'GOOD', min: 10, labelKey: 'weather:visibilityLevel.good' },
];

/** Độ ẩm tương đối (%): < 30 khô; 30-60 dễ chịu; 60-80 ẩm; từ 80 trở lên rất ẩm. */
export const HUMIDITY_LEVELS = [
  { key: 'DRY', min: 0, labelKey: 'weather:humidityLevel.dry' },
  { key: 'COMFORTABLE', min: 30, labelKey: 'weather:humidityLevel.comfortable' },
  { key: 'HUMID', min: 60, labelKey: 'weather:humidityLevel.humid' },
  { key: 'VERY_HUMID', min: 80, labelKey: 'weather:humidityLevel.veryHumid' },
];

/**
 * Xu hướng khí áp như khí áp kế: chênh lệch áp suất từ giờ hiện tại tới `hours` giờ sau (hPa); dưới `steadyHpa`
 * coi là ổn định, từ `strongHpa` là biến đổi mạnh. service2 trả áp suất quy về mực biển (pressure_msl) nên so được
 * giữa các vùng; thẻ hiện tại vẫn hiển thị xu hướng vì xu hướng mới báo hiệu thời tiết chuyển xấu / tốt lên.
 */
export const PRESSURE_TREND = { hours: 3, steadyHpa: 0.5, strongHpa: 3 };

export const PRESSURE_TRENDS = {
  FALLING: { key: 'FALLING', labelKey: 'weather:pressureTrend.falling' },
  STEADY: { key: 'STEADY', labelKey: 'weather:pressureTrend.steady' },
  RISING: { key: 'RISING', labelKey: 'weather:pressureTrend.rising' },
};

/**
 * Nguy cơ dông sét (thunderRisk của service2, tính từ CAPE, chỉ số nâng LI, khả năng mưa và mã thời tiết).
 * Mức do backend xếp nên chú giải không ghi khoảng số; minCape chỉ để tham khảo ngưỡng CAPE gốc (J/kg).
 */
export const THUNDER_RISK_LEVELS = [
  { key: 'NONE', minCape: 0, color: 'var(--thunder-none, #94a3b8)' },
  { key: 'LOW', minCape: 300, color: 'var(--thunder-low, #22a050)' },
  { key: 'MODERATE', minCape: 1000, color: 'var(--thunder-moderate, #e3b505)' },
  { key: 'HIGH', minCape: 2500, color: 'var(--thunder-high, #ea6a10)' },
  { key: 'VERY_HIGH', minCape: 3500, color: 'var(--thunder-very-high, #a51d1d)' },
].map((level) => ({ ...level, labelKey: `forecast:thunder.levels.${level.key}` }));

/** Từ mức này trở lên thì gắn biểu tượng sét lên thẻ giờ / huy hiệu dông ở bảng 7 ngày. */
export const THUNDER_NOTABLE_FROM = 'MODERATE';

/**
 * Trạng thái biển theo độ cao sóng có nghĩa (m, thang WMO / Douglas; backend trả sẵn `seaState`, thiếu thì FE tự xếp
 * theo `min`). Các mức từ HIGH trở lên dùng chung một màu.
 */
export const SEA_STATES = [
  { key: 'CALM', min: 0, color: 'var(--sea-calm, #0ea5e9)' },
  { key: 'SMOOTH', min: 0.1, color: 'var(--sea-calm, #0ea5e9)' },
  { key: 'SLIGHT', min: 0.5, color: 'var(--sea-slight, #22a050)' },
  { key: 'MODERATE', min: 1.25, color: 'var(--sea-moderate, #e3b505)' },
  { key: 'ROUGH', min: 2.5, color: 'var(--sea-rough, #ea6a10)' },
  { key: 'VERY_ROUGH', min: 4, color: 'var(--sea-very-rough, #dc2626)' },
  { key: 'HIGH', min: 6, color: 'var(--sea-high, #7e22ce)' },
  { key: 'VERY_HIGH', min: 9, color: 'var(--sea-high, #7e22ce)' },
  { key: 'PHENOMENAL', min: 14, color: 'var(--sea-high, #7e22ce)' },
].map((level) => ({ ...level, labelKey: `forecast:marine.seaState.${level.key}` }));

/** Cảnh báo sóng của điểm biển (warning của backend): biển động (sóng từ 2,5 m), nguy hiểm (từ 4 m). */
export const MARINE_WARNINGS = {
  WARNING: { key: 'WARNING', tone: 'warning', labelKey: 'forecast:marine.warning.WARNING' },
  DANGER: { key: 'DANGER', tone: 'danger', labelKey: 'forecast:marine.warning.DANGER' },
};

/**
 * Độ thiếu hụt áp suất hơi nước VPD (kPa): dưới 0,4 không khí quá ẩm (cây thoát hơi kém, dễ nấm bệnh); 0,4-1,6
 * thuận lợi cho đa số cây trồng; từ 1,6 cây bị stress mất nước.
 */
export const VPD_LEVELS = [
  { key: 'LOW', min: 0, color: 'var(--info, #2563eb)' },
  { key: 'OPTIMAL', min: 0.4, color: 'var(--success, #16a34a)' },
  { key: 'HIGH', min: 1.6, color: 'var(--warning, #d97706)' },
].map((level) => ({ ...level, labelKey: `forecast:agri.vpdLevel.${level.key}` }));

/** Độ ẩm đất lớp mặt 0-1 cm (% thể tích): dưới 15 khô, 15-40 đủ ẩm, từ 40 gần bão hòa (dễ úng). */
export const SOIL_MOISTURE_LEVELS = [
  { key: 'DRY', min: 0, color: 'var(--warning, #d97706)' },
  { key: 'ADEQUATE', min: 15, color: 'var(--success, #16a34a)' },
  { key: 'WET', min: 40, color: 'var(--info, #2563eb)' },
].map((level) => ({ ...level, labelKey: `forecast:agri.soilLevel.${level.key}` }));
