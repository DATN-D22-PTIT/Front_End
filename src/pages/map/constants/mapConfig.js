import { DEFAULT_RADAR, DEFAULT_SOVEREIGNTY_LABELS, defaultAttributions } from '@/constants/mapSources';

/** Chu kỳ tải lại thời tiết hiện tại (backend cập nhật 15 phút/lần). */
export const MAP_WEATHER_REFRESH_MS = 10 * 60 * 1000;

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
