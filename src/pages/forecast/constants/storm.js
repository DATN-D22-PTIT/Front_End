/** Băng cảnh báo bão / áp thấp nhiệt đới trên trang Dự báo (GET /map/storms của service1, nguồn GDACS). */

/** Lấy các cơn bão hoạt động hoặc vừa kết thúc trong số ngày này (tham số `days` của API). */
export const STORM_DAYS = 7;

/** Số cơn hiện tối đa trên băng (nhiều hơn thì gộp thành dòng "và N cơn khác"). */
export const STORM_BANNER_MAX = 2;

/** Cấp bão theo gió duy trì mạnh nhất (thang Việt Nam); nhãn: forecast:storm.category.<key>. */
export const STORM_CATEGORIES = ['LOW', 'TROPICAL_DEPRESSION', 'STORM', 'SEVERE_STORM', 'VERY_SEVERE_STORM', 'SUPER_TYPHOON'];

/** Màu băng theo mức cảnh báo GDACS (tone: warning / danger / info -> token --advisory-*). */
export const STORM_ALERT_TONE = { RED: 'danger', ORANGE: 'warning', GREEN: 'info' };

/** Thứ tự ưu tiên khi xếp các cơn bão (mức cảnh báo cao lên trước). */
export const STORM_ALERT_RANK = { RED: 3, ORANGE: 2, GREEN: 1 };

/**
 * Cấp gió Beaufort mở rộng dùng trong bản tin bão của Việt Nam: [cấp, tốc độ gió thấp nhất km/h]. Từ cấp 6 (39 km/h)
 * là áp thấp nhiệt đới, từ cấp 8 là bão, từ cấp 16 là siêu bão mạnh nhất (cấp 17: từ 202 km/h).
 */
export const BEAUFORT_KMH = [
  [6, 39],
  [7, 50],
  [8, 62],
  [9, 75],
  [10, 89],
  [11, 103],
  [12, 118],
  [13, 134],
  [14, 150],
  [15, 167],
  [16, 184],
  [17, 202],
];
