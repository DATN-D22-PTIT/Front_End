import { DEFAULT_LOCATION } from '@/constants/location';

/**
 * Tùy chọn cá nhân mặc định (UC6.4) khi localStorage chưa có hoặc thiếu mục; PreferencesProvider ghép bản đã lưu lên trên.
 * Đăng nhập thì giá trị lưu theo tài khoản (GET /preferences) được ưu tiên (PreferencesSync).
 * Cài đặt thông báo (UC6.5) lưu theo tài khoản qua API (NotificationContext), không nằm ở đây.
 */
export const DEFAULT_PREFS = {
  defaultRegion: { code: DEFAULT_LOCATION.code, name: DEFAULT_LOCATION.name, lat: DEFAULT_LOCATION.lat, lon: DEFAULT_LOCATION.lon },
  tempUnit: 'C',
  windUnit: 'kmh',
};

/** Đơn vị nhiệt độ (giá trị khớp tempUnit của service1); label là ký hiệu, không dịch. */
export const TEMP_UNITS = [
  { label: '°C', value: 'C' },
  { label: '°F', value: 'F' },
];

/** Đơn vị tốc độ gió (giá trị khớp windUnit của service1); label là ký hiệu, không dịch. */
export const WIND_UNITS = [
  { label: 'km/h', value: 'kmh' },
  { label: 'm/s', value: 'ms' },
];

/**
 * Đồng bộ tùy chọn với tài khoản (PreferencesSync):
 * - DEBOUNCE_MS: chờ người dùng ngừng đổi rồi mới gửi PUT /preferences (gộp nhiều lần đổi liên tiếp);
 * - PROVINCE_CODE: server chỉ lưu vị trí mặc định là tỉnh / thành (mã 2 chữ số); vị trí mặc định là phường / xã (đặt ở
 *   trang Dự báo) chỉ lưu ở trình duyệt.
 */
export const PREFERENCES_SYNC = {
  DEBOUNCE_MS: 800,
  PROVINCE_CODE: /^\d{2}$/,
};
