/**
 * Thông số thiên văn của thẻ "Mặt trời & Mặt trăng" (trang Dự báo).
 * Giờ mọc / lặn, độ dài ngày lấy từ service2 (Open-Meteo); FE chỉ tự tính khi API chưa có, và để so độ dài ngày với
 * hôm qua (tính cả hai ngày cùng một công thức cho chênh lệch nhất quán).
 */

/** Độ cao mặt trời (độ) lúc mọc / lặn: mép trên đĩa chạm chân trời, đã tính khúc xạ khí quyển. */
export const SUNRISE_ALTITUDE = -0.833;

/** Giờ vàng: mặt trời ở thấp, từ 4° dưới tới 6° trên chân trời (ánh sáng vàng, bóng dài). */
export const GOLDEN_HOUR = { minAltitude: -4, maxAltitude: 6 };

/** Bước dò độ cao mặt trời (phút); thời điểm cắt ngưỡng được nội suy tuyến tính trong mỗi bước. */
export const SUN_SCAN_STEP_MIN = 2;

/** Chênh độ dài ngày so với hôm qua dưới mức này (giây) coi như bằng nhau. */
export const DAYLIGHT_SAME_SEC = 20;

/** Tháng giao hội (trung bình, ngày) và một lần trăng mới mốc (2000-01-06 18:14 UTC) để tính pha trăng dự phòng. */
export const SYNODIC_MONTH_DAYS = 29.530588853;
export const NEW_MOON_EPOCH_MS = Date.UTC(2000, 0, 6, 18, 14);

/** 8 pha trăng theo thứ tự (pha 0..1 chia 8 khoảng, tâm khoảng đầu là trăng mới). */
export const MOON_PHASES = [
  'NEW',
  'WAXING_CRESCENT',
  'FIRST_QUARTER',
  'WAXING_GIBBOUS',
  'FULL',
  'WANING_GIBBOUS',
  'LAST_QUARTER',
  'WANING_CRESCENT',
];

/** Pha mốc để tìm ngày kế tiếp: trăng tròn (0,5) và trăng mới (0 / 1). */
export const MOON_TARGETS = { FULL: 0.5, NEW: 1 };

/** Kích thước (viewBox) cung mặt trời của SunArc: chân trời ở y = horizon, cung elip bán trục rx × ry. */
export const SUN_ARC = { width: 260, height: 132, horizon: 112, rx: 112, ry: 92, sunRadius: 9 };

/** Chu kỳ cập nhật "bây giờ" của thẻ (ms). */
export const NOW_TICK_MS = 60000;
