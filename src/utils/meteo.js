/** Công thức khí tượng dùng chung (không phụ thuộc giao diện). */

import { BEAUFORT_LOWER_KNOTS, KM_PER_NAUTICAL_MILE } from '@/constants/beaufort';

// Hệ số Magnus theo Sonntag (1990), sai số < 0,35 °C trong khoảng -45..60 °C.
const MAGNUS_A = 17.62;
const MAGNUS_B = 243.12;

/**
 * Điểm sương (°C) từ nhiệt độ (°C) và độ ẩm tương đối (%) theo công thức Magnus.
 * Thiếu dữ liệu hoặc độ ẩm <= 0 -> null.
 */
export function dewPoint(tempC, humidity) {
  if (tempC == null || humidity == null) return null;
  const t = Number(tempC);
  const rh = Math.min(100, Number(humidity));
  if (!Number.isFinite(t) || !Number.isFinite(rh) || rh <= 0) return null;
  const gamma = Math.log(rh / 100) + (MAGNUS_A * t) / (MAGNUS_B + t);
  return Math.round(((MAGNUS_B * gamma) / (MAGNUS_A - gamma)) * 10) / 10;
}

// Chân mây đối lưu ước tính: mỗi 1 °C chênh lệch nhiệt độ - điểm sương ứng với khoảng 125 m (công thức Espy).
const CLOUD_BASE_M_PER_C = 125;

/**
 * Độ cao chân mây ước tính (m) = 125 × (nhiệt độ − điểm sương), cùng công thức với service2 (dùng khi API chưa trả
 * cloudBase). Thiếu số liệu hoặc điểm sương cao hơn nhiệt độ (sai số đo) -> null.
 */
export function cloudBaseHeight(tempC, dewPointC) {
  if (tempC == null || dewPointC == null) return null;
  const spread = Number(tempC) - Number(dewPointC);
  if (!Number.isFinite(spread) || spread < 0) return null;
  return Math.round(spread * CLOUD_BASE_M_PER_C);
}

/**
 * Góc mũi tên chỉ hướng gió THỔI TỚI (độ, chiều kim đồng hồ từ hướng Bắc) từ hướng gió khí tượng
 * (hướng gió thổi TỪ đó tới, vd. 0° = gió Bắc thổi về phía Nam). null nếu thiếu.
 */
export const windArrowAngle = (deg) => (deg == null || Number.isNaN(Number(deg)) ? null : (Number(deg) + 180) % 360);

/** Cấp gió Beaufort (0-12, bảng Met Office) của tốc độ gió km/h; thiếu số liệu -> null. */
export function beaufortForce(kmh) {
  if (kmh == null || !Number.isFinite(Number(kmh))) return null;
  const knots = Math.round(Number(kmh) / KM_PER_NAUTICAL_MILE);
  return BEAUFORT_LOWER_KNOTS.reduce((force, min, n) => (knots >= min ? n : force), 0);
}
