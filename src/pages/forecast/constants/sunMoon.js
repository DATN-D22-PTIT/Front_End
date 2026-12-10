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
export const SUN_ARC = { width: 400, height: 158, horizon: 134, rx: 150, ry: 104, sunRadius: 10 };

/** Mặt trời ở gần chân trời (phần đầu / cuối của cung, 0..1): dùng ảnh trời lúc bình minh / hoàng hôn. Chỉ để trang trí. */
export const SUN_LOW_FRACTION = 0.1;

/**
 * Ảnh chụp bầu trời làm nền cung mặt trời (Wikimedia Commons, cắt lại):
 * day    "Grassy fields under blue skies at Tellico Plains, Tennessee" - phạm vi công cộng
 * cloudy "Cloudy skies over mountains (27270782405)" - phạm vi công cộng
 * low    "Sunset sky silhouette" - CC0
 * night  "Yosemite cliff under stars (Unsplash)" - CC0 (STARS_IMAGE cùng ảnh)
 */
export const SKY_IMAGES = {
  day: '/images/weather/sky-day.webp',
  cloudy: '/images/weather/sky-cloudy.webp',
  low: '/images/weather/sky-low-sun.webp',
  night: '/images/weather/sky-night.webp',
};

/** Trạng thái thời tiết (WEATHER_CONDITIONS) dùng ảnh trời quang; còn lại dùng ảnh trời nhiều mây. */
export const CLEAR_SKY_CONDITIONS = ['sunny', 'partly', 'clear_night'];

/** Ảnh mặt gần của Mặt Trăng, dựng từ bản đồ LROC của NASA (CGI Moon Kit, https://svs.gsfc.nasa.gov/4720). */
export const MOON_IMAGE = '/images/weather/moon-near-side.webp';

/** Ảnh trời sao làm nền đĩa trăng. */
export const STARS_IMAGE = '/images/weather/sky-stars.webp';

/** Chu kỳ cập nhật "bây giờ" của thẻ (ms). */
export const NOW_TICK_MS = 60000;
