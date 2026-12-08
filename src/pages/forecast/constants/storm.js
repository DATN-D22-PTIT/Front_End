/** Băng cảnh báo bão / áp thấp nhiệt đới trên trang Dự báo (GET /map/storms của service1, nguồn GDACS). */

/** Lấy các cơn bão hoạt động hoặc vừa kết thúc trong số ngày này (tham số `days` của API). */
export const STORM_DAYS = 7;

/** Số cơn hiện tối đa trên băng (nhiều hơn thì gộp thành dòng "và N cơn khác"). */
export const STORM_BANNER_MAX = 2;

/** Cấp theo cấp Beaufort của gió duy trì (mã của service1: dưới cấp 6 / áp thấp nhiệt đới / bão); nhãn: forecast:storm.category.<key>. */
export const STORM_CATEGORIES = ['LOW', 'TROPICAL_DEPRESSION', 'STORM'];

/** Màu băng theo mức cảnh báo GDACS (tone: warning / danger / info -> token --advisory-*). */
export const STORM_ALERT_TONE = { RED: 'danger', ORANGE: 'warning', GREEN: 'info' };

/** Thứ tự ưu tiên khi xếp các cơn bão (mức cảnh báo cao lên trước). */
export const STORM_ALERT_RANK = { RED: 3, ORANGE: 2, GREEN: 1 };
