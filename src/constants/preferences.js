import { DEFAULT_LOCATION } from '@/constants/location';

/**
 * Tùy chọn cá nhân mặc định (UC6.4) khi localStorage chưa có hoặc thiếu mục; PreferencesProvider ghép bản đã lưu lên trên.
 * Cài đặt thông báo (UC6.5) lưu theo tài khoản qua API (NotificationContext), không nằm ở đây.
 */
export const DEFAULT_PREFS = {
  defaultRegion: { code: DEFAULT_LOCATION.code, name: DEFAULT_LOCATION.name, lat: DEFAULT_LOCATION.lat, lon: DEFAULT_LOCATION.lon },
  tempUnit: 'C',
  windUnit: 'kmh',
};
