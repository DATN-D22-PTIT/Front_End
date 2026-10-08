import { DEFAULT_RADAR, DEFAULT_SOVEREIGNTY_LABELS, defaultAttributions } from '@/constants/mapSources';

/** Chu kỳ tải lại thời tiết hiện tại (backend cập nhật 15 phút/lần). */
export const MAP_WEATHER_REFRESH_MS = 10 * 60 * 1000;

/** Chu kỳ tải lại lưới thời tiết của bản đồ nhiệt (backend ghi lưới mỗi giờ, phút thứ 5). */
export const MAP_GRID_REFRESH_MS = 10 * 60 * 1000;

/**
 * Bản đồ nhiệt (UC1.5): raster nội suy IDW từ các điểm lưới, cắt theo ranh giới tỉnh, phủ khung VIETNAM_BOUNDS.
 * PX_PER_DEGREE: độ phân giải ảnh cuối (px mỗi độ kinh, ~1264 × 1415 px); CELL_PX: một ô nội suy = CELL_PX × CELL_PX px
 * ảnh cuối (~0,05°, trình duyệt làm mượt khi phóng); RADIUS_DEGREES: bán kính lấy điểm lưới (lưới cách 0,45°), ô không
 * có điểm nào trong bán kính lấy điểm gần nhất; SLICE_MS: thời gian tính tối đa mỗi lượt rảnh (trang không bị khựng);
 * PROVINCE_FILL_OPACITY: độ tô của lớp tỉnh khi đang hiện bản đồ nhiệt (chỉ còn viền);
 * OPACITY: độ đậm của ảnh theo bản đồ nền / mức zoom (như lớp tỉnh: phóng to thì nhạt dần để lộ bản đồ nền).
 */
export const HEATMAP = {
  PX_PER_DEGREE: 80,
  CELL_PX: 4,
  RADIUS_DEGREES: 1.1,
  SLICE_MS: 8,
  PROVINCE_FILL_OPACITY: 0,
  OPACITY: { NO_BASEMAP: 0.85, COUNTRY: 0.72, REGION: 0.62, CLOSE: 0.52 },
};

/** Chu kỳ tải lại danh sách khung radar RainViewer. */
export const RAIN_RADAR_REFRESH_MS = 5 * 60 * 1000;

/** Số tỉnh tối đa được tải lớp xã cùng lúc (theo khung nhìn). */
export const MAX_COMMUNE_PROVINCES = 6;

/** Cấu hình trang Bản đồ mặc định khi chưa lấy được GET /map/config (từng mục backend trả về sẽ ghi đè). */
export const DEFAULT_MAP_CONFIG = {
  basemap: null, // không có style đã vá chủ quyền thì không hiển thị nền vector bên ngoài
  view: { center: [16.2, 106.3], zoom: 5.5, minZoom: 4, maxZoom: 18, maxBounds: [[3, 98], [25, 122]] },
  communeMinZoom: 9,
  radar: DEFAULT_RADAR,
  sovereigntyLabels: DEFAULT_SOVEREIGNTY_LABELS,
  get attributions() {
    return defaultAttributions();
  },
};

/** Chu kỳ tải lại danh sách cảnh báo 48 giờ tới (backend cập nhật dự báo theo giờ, phút thứ 10). */
export const ADVISORY_REFRESH_MS = 15 * 60 * 1000;

/** Cảnh báo + giờ đi làm của một tỉnh (popup) giữ trong bộ nhớ bao lâu trước khi tải lại; lỗi thì thử lại sau RETRY_MS. */
export const REGION_ADVISORY_CACHE = { TTL_MS: 10 * 60 * 1000, RETRY_MS: 60 * 1000 };

/** Chu kỳ tải lại Địa điểm của tôi (thời tiết hiện tại + cảnh báo của các tỉnh yêu thích). */
export const FAVORITES_REFRESH_MS = 10 * 60 * 1000;

/**
 * Bay tới một tỉnh khi bấm trong bảng Cảnh báo / Địa điểm của tôi: khớp khung tỉnh (PADDING px, tối đa MAX_ZOOM, dưới
 * ngưỡng lớp xã để huy hiệu cảnh báo vẫn hiện); tỉnh có quần đảo xa bờ (khung rộng hơn MAX_SPAN_DEGREES, vd. Đà Nẵng có
 * Hoàng Sa, Khánh Hòa có Trường Sa) thì bay tới tâm tỉnh ở mức ZOOM.
 */
export const FOCUS_PROVINCE = { PADDING: 48, MAX_ZOOM: 8, MAX_SPAN_DEGREES: 4, ZOOM: 7.5, DURATION_S: 0.9 };

/** Màn hẹp (trùng breakpoint CSS của trang Bản đồ): bảng Cảnh báo / Địa điểm của tôi mở dạng bảng trượt từ dưới lên. */
export const MOBILE_MEDIA_QUERY = '(max-width: 767px)';

/**
 * Cột trái trang Bản đồ (màn rộng): bảng chọn lớp (phần "Mở rộng" thu gọn mặc định) và bên dưới một bảng 2 thẻ "Cảnh báo"
 * (gồm bão / ATNĐ đang hoạt động ở đầu danh sách) | "Địa điểm của tôi" (màn hẹp: bảng trượt từ dưới lên).
 * Nhớ theo trình duyệt: thẻ đang chọn, bảng thẻ đang mở / thu gọn, phần "Mở rộng" của bảng chọn lớp.
 */
export const MAP_SIDE_TABS = { ADVISORIES: 'advisories', FAVORITES: 'favorites' };
export const MAP_SIDE_PANEL_DEFAULT = { open: true, tab: MAP_SIDE_TABS.ADVISORIES, layersExpanded: false };
/** Chiều cao tối thiểu (px) để bảng 2 thẻ hiện nội dung dưới bảng chọn lớp đang mở phần "Mở rộng"; ít hơn thì chỉ hiện hàng thẻ. */
export const SIDE_PANEL_MIN_PX = 140;

/** Danh sách giờ dự báo của thanh thời gian (GET /map/weather/times): backend cập nhật dự báo lưới 3 giờ/lần. */
export const WEATHER_TIMES_REFRESH_MS = 10 * 60 * 1000;

/**
 * Thanh thời gian (số giờ, mốc ngày, nhãn đều lấy theo danh sách giờ backend trả - hiện 24 giờ, bước 1 giờ):
 * PLAY_STEP_MS - thời gian dừng ở mỗi giờ khi phát (chỉ đếm sau khi số liệu giờ đó đã tải xong); THUMB_PX - đường kính nút
 * kéo (đặt mốc ngày đúng tâm nút); DAY_LABEL_MIN_GAP - khoảng cách tối thiểu (phần chiều dài thanh, 0..1) giữa 2 nhãn ngày,
 * gần hơn thì bỏ nhãn sau.
 */
export const TIMELINE = { PLAY_STEP_MS: 1400, THUMB_PX: 16, DAY_LABEL_MIN_GAP: 0.08 };

/**
 * Bộ nhớ đệm giá trị lớp / lưới theo (lớp, giờ dự báo) để phát lại thanh thời gian không phải tải lại: giữ tối đa
 * MAX_ENTRIES mục, mỗi mục TTL_MS (dự báo lưới chỉ đổi 3 giờ/lần).
 */
export const FORECAST_CACHE = { TTL_MS: 10 * 60 * 1000, MAX_ENTRIES: 240 };

/** Bão / ATNĐ (GDACS): số ngày lấy sự kiện đã kết thúc gần đây và chu kỳ tải lại (backend cập nhật 30 phút/lần). */
export const STORM_DAYS = 7;
export const STORM_REFRESH_MS = 15 * 60 * 1000;

/** Biển (Open-Meteo Marine): backend cập nhật 3 giờ/lần; popup tải chuỗi MARINE_SERIES_HOURS giờ. */
export const MARINE_REFRESH_MS = 30 * 60 * 1000;
export const MARINE_SERIES_HOURS = 72;

/** Lũ sông (GloFAS): backend cập nhật hằng ngày; popup tải chuỗi FLOOD_SERIES_DAYS ngày. */
export const FLOOD_REFRESH_MS = 60 * 60 * 1000;
export const FLOOD_SERIES_DAYS = 30;

/** Chuỗi chi tiết của popup điểm biển / trạm lũ giữ trong bộ nhớ bao lâu; lỗi thì thử lại sau RETRY_MS (mở lại popup). */
export const DETAIL_CACHE = { TTL_MS: 15 * 60 * 1000, RETRY_MS: 60 * 1000 };

/** Bay tới vị trí hiện tại của bão khi bấm trong danh sách bão. */
export const FOCUS_STORM = { ZOOM: 5.5, DURATION_S: 0.9 };
