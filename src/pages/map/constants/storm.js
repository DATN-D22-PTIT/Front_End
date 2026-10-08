/**
 * Bão / áp thấp nhiệt đới (service1 /map/storms, nguồn GDACS). Cấp theo gió duy trì lớn nhất, thang Việt Nam (mã cố định
 * của service1): LOW dưới cấp 6 (< 39 km/h), TROPICAL_DEPRESSION cấp 6-7, STORM cấp 8-9, SEVERE_STORM cấp 10-11,
 * VERY_SEVERE_STORM cấp 12-13, SUPER_TYPHOON từ cấp 14. Tên: map:storm.categories.<CAT>, khoảng cấp gió
 * map:storm.categoryLevels.<CAT>.
 */
export const STORM_CATEGORIES = ['LOW', 'TROPICAL_DEPRESSION', 'STORM', 'SEVERE_STORM', 'VERY_SEVERE_STORM', 'SUPER_TYPHOON'];

/** Cấp -> hậu tố lớp màu map-storm-c--<tone> (token --storm-<tone> trong styles/theme.css). Cấp lạ dùng 'low'. */
export const STORM_CATEGORY_TONE = {
  LOW: 'low',
  TROPICAL_DEPRESSION: 'td',
  STORM: 'ts',
  SEVERE_STORM: 'sts',
  VERY_SEVERE_STORM: 'ty',
  SUPER_TYPHOON: 'sty',
};

/** Mức cảnh báo GDACS -> tone của Pill (nhãn map:storm.alertLevels.<LEVEL>). */
export const STORM_ALERT_TONE = { GREEN: 'success', ORANGE: 'warning', RED: 'danger' };

/**
 * Cận dưới (km/h) của cấp gió Beaufort 1..17 (bảng cấp gió của Việt Nam): cấp = số mốc <= tốc độ gió.
 * Dùng để ghi "cấp 12" cạnh tốc độ gió trong popup / tooltip.
 */
export const BEAUFORT_KMH = [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118, 134, 150, 167, 184, 202];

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
