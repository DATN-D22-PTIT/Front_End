/**
 * Bão / áp thấp nhiệt đới (service1 /map/storms, nguồn GDACS). Cấp theo cấp Beaufort (bảng Met Office) của gió duy trì
 * (mã cố định của service1): LOW dưới cấp 6, TROPICAL_DEPRESSION cấp 6-7, STORM từ cấp 8 (QĐ 18/2021/QĐ-TTg). Không chia
 * bão mạnh / siêu bão (chưa kiểm chứng bảng cấp của văn bản). Tên: map:storm.categories.<CAT>, khoảng cấp gió
 * map:storm.categoryLevels.<CAT>.
 */
export const STORM_CATEGORIES = ['LOW', 'TROPICAL_DEPRESSION', 'STORM'];

/** Cấp -> hậu tố lớp màu map-storm-c--<tone> (token --storm-<tone> trong styles/theme.css). Cấp lạ dùng 'low'. */
export const STORM_CATEGORY_TONE = {
  LOW: 'low',
  TROPICAL_DEPRESSION: 'td',
  STORM: 'ts',
};

/** Mức cảnh báo GDACS -> tone của Pill (nhãn map:storm.alertLevels.<LEVEL>). */
export const STORM_ALERT_TONE = { GREEN: 'success', ORANGE: 'warning', RED: 'danger' };

/**
 * Kích thước (px): ICON_PX biểu tượng vị trí hiện tại; POINT_RADIUS bán kính điểm đường đi, từ ZOOMED_FROM thì
 * POINT_RADIUS_ZOOMED; CURRENT_RING_PX vòng sáng quanh bão đang hoạt động.
 */
export const STORM_MARKER = { ICON_PX: 30, POINT_RADIUS: 4, POINT_RADIUS_ZOOMED: 5.5, ZOOMED_FROM: 7 };

/** Số điểm dự báo tối đa liệt kê trong popup bão (các mốc kế tiếp theo thời gian). */
export const STORM_FORECAST_ROWS = 6;

/**
 * Khung kéo bản đồ (maxBounds của /map/config) được nới thêm để thấy cả đường đi bão ngoài khung Việt Nam (vd. phía đông
 * Philippines), lề PAD_DEGREES độ; tắt lớp bão thì trả lại khung cũ.
 */
export const STORM_BOUNDS = { PAD_DEGREES: 2 };
