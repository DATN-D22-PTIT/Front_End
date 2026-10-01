import { DEFAULT_LOCATION } from '@/constants/location';

/**
 * Tùy chọn cá nhân mặc định (UC6.4, UC6.5) khi localStorage chưa có hoặc thiếu mục;
 * PreferencesProvider ghép bản đã lưu lên trên.
 */
export const DEFAULT_PREFS = {
  defaultRegion: { code: DEFAULT_LOCATION.code, name: DEFAULT_LOCATION.name, lat: DEFAULT_LOCATION.lat, lon: DEFAULT_LOCATION.lon },
  tempUnit: 'C',
  windUnit: 'kmh',
  notify: { severeWeather: true, simulationDone: true, systemUpdate: false },
  channels: { inApp: true, email: true, sms: false },
};
