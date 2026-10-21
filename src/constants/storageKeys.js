/**
 * Khóa localStorage / sessionStorage của ứng dụng (một nơi duy nhất).
 * KHÔNG đổi giá trị: người dùng sẽ mất cài đặt / phiên đăng nhập đã lưu.
 * index.html có script inline đọc THEME_RESOLVED và THEME_SKY (không import được) - đổi ở đây thì sửa cả ở đó.
 */
export const STORAGE_KEYS = {
  // localStorage
  ACCESS_TOKEN: 'wf_access_token',
  REFRESH_TOKEN: 'wf_refresh_token',
  PREFERENCES: 'wf_prefs',
  LANGUAGE: 'wf_lang',
  THEME_MODE: 'wf_theme_mode',
  THEME_RESOLVED: 'wf_theme_resolved',
  THEME_SKY: 'wf_theme_sky',
  MAP_PANELS: 'wf_map_panels', // bảng Cảnh báo / Địa điểm của tôi trên trang Bản đồ đang mở hay thu gọn
  // Cảnh báo thời tiết trên trang Bản đồ (huy hiệu + thẻ Cảnh báo) bật / tắt. Giữ giá trị khóa cũ của công tắc huy hiệu
  // để lựa chọn đã lưu được dùng tiếp (không cần chuyển dữ liệu).
  MAP_ALERTS: 'wf_map_advisory_badges',
  SIDEBAR_COLLAPSED: 'wf_sidebar_collapsed', // menu trái (desktop) đang thu gọn: 'true' | 'false'
  // sessionStorage
  DEMO_ACCESS: 'wf_demo_access',
  SESSION_ID: 'wf_session_id',
};

/**
 * Khóa cũ đã đổi tên: nơi đọc khóa mới chuyển giá trị còn ở khóa cũ sang một lần rồi xóa khóa cũ.
 * SIDEBAR_COLLAPSED: bản trước dùng tiền tố 'wt_' khác với các khóa còn lại.
 */
export const LEGACY_STORAGE_KEYS = {
  SIDEBAR_COLLAPSED: 'wt_sidebar_collapsed',
};
