/**
 * Thang mức của các chỉ số thời tiết ở trang Dự báo; chỉ những thang có nguồn (UV: WHO, US AQI: US EPA, sương mù / trạng
 * thái biển: WMO) mới hiện nhãn (docs/tieu-chuan-khi-tuong.md của backend).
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
 * Chất lượng không khí theo thang US AQI, tên mức của US EPA / AirNow (cùng mốc với service1: Good 0-50, Moderate 51-100,
 * Unhealthy for Sensitive Groups 101-150, Unhealthy 151-200, Very Unhealthy 201-300, Hazardous từ 301). Đây là US AQI do
 * mô hình CAMS tính, không phải VN_AQI; không kèm khuyến cáo sức khỏe. Backend trả sẵn `level` thì ưu tiên mã đó.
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
}));

/**
 * Độ dày hiệu ứng mưa (hình động ở thẻ hiện tại) theo lượng mưa trong giờ (mm/h). Mốc chỉ để vẽ, KHÔNG hiển thị thành nhãn
 * phân loại (chưa có tiêu chuẩn chính thức cho cường độ mưa theo giờ).
 */
export const RAIN_LEVELS = [
  { key: 'NONE', min: 0 },
  { key: 'LIGHT', min: 0.1 },
  { key: 'MODERATE', min: 2.5 },
  { key: 'HEAVY', min: 7.6 },
  { key: 'VIOLENT', min: 50 },
];

/** Hiệu ứng mưa thưa khi giờ hiện tại chưa mưa nhưng khả năng mưa (%) từ mốc này (chỉ để vẽ, không hiển thị nhãn). */
export const RAIN_POSSIBLE = { key: 'POSSIBLE', minChance: 30 };

/** Tầm nhìn xa dưới mốc này (km) là sương mù (WMO International Cloud Atlas); các khoảng khác không xếp mức. */
export const FOG_VISIBILITY_KM = 1;
export const FOG_LEVEL = { key: 'FOG', labelKey: 'weather:visibilityLevel.fog' };

/**
 * Chênh lệch khí áp từ giờ hiện tại tới `hours` giờ sau (hPa): chỉ nêu tăng / giảm bao nhiêu. `steadyHpa` = nửa đơn vị
 * hiển thị (0,1 hPa), tức chênh lệch hiển thị bằng 0 thì ghi "không đổi" (không phải ngưỡng khí tượng). `strongHpa` chỉ
 * dùng cho tốc độ hiệu ứng hình động.
 */
export const PRESSURE_TREND = { hours: 3, steadyHpa: 0.05, strongHpa: 3 };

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
 * Trạng thái biển theo độ cao sóng có nghĩa (m, bảng WMO mã 3700; backend trả sẵn `seaState`, thiếu thì FE tự xếp theo
 * `min`: sóng lớn hơn min, giá trị đúng cận thuộc mức thấp hơn). Các mức từ HIGH trở lên dùng chung một màu.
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

/** Cảnh báo sóng của điểm biển (warning của backend): sóng trên 2,5 m ("rough"), trên 4 m ("very rough"), bảng WMO mã 3700. */
export const MARINE_WARNINGS = {
  WARNING: { key: 'WARNING', tone: 'warning', labelKey: 'forecast:marine.warning.WARNING' },
  DANGER: { key: 'DANGER', tone: 'danger', labelKey: 'forecast:marine.warning.DANGER' },
};
