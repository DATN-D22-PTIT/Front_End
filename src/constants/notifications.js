import { QUERY_PARAMS, ROUTES, withQuery } from '@/constants/routes';

/**
 * Thông báo trong ứng dụng (UC6.5): chuông ở topbar (NotificationBell), trang Thông báo và cài đặt ở Tài khoản → Tùy chọn.
 * Dữ liệu thật từ service1 qua /api/v1/notifications/** (services/notificationApi), chỉ khi đã đăng nhập.
 */

/** Nơi sửa cài đặt thông báo: Tài khoản → tab Tùy chọn. */
export const NOTIFICATION_SETTINGS_ROUTE = withQuery(ROUTES.ACCOUNT, { [QUERY_PARAMS.TAB]: 'preferences' });

/** Mức độ -> tông màu hiển thị (class tone-<tông> của NotificationIcon, prop tone của Pill). */
export const SEVERITY_TONE = { DANGER: 'danger', WARNING: 'warning', INFO: 'info' };

/** Mức độ từ thấp đến cao (chọn "mức tối thiểu" trong cài đặt); nhãn = t(`notifications:severity.${code}`). */
export const NOTIFICATION_SEVERITIES = ['INFO', 'WARNING', 'DANGER'];

/**
 * Loại thông báo -> icon; nhãn = t(`notifications:typeNames.${code}`).
 * SIMULATION giữ chỗ (backend chưa phát sinh); loại không có trong bảng dùng NOTIFICATION_FALLBACK_ICON.
 */
export const NOTIFICATION_TYPES = {
  SEVERE_WEATHER: { icon: 'pi pi-exclamation-triangle' },
  TEMPERATURE_ALERT: { icon: 'pi pi-sun' },
  RAIN_ALERT: { icon: 'pi pi-cloud' },
  DAILY_SUMMARY: { icon: 'pi pi-calendar-clock' },
  SYSTEM: { icon: 'pi pi-megaphone' },
  SIMULATION: { icon: 'pi pi-sliders-h' },
};

export const NOTIFICATION_FALLBACK_ICON = 'pi pi-bell';

/** Loại bật / tắt được trong cài đặt và lọc được ở trang Thông báo, theo thứ tự hiển thị (khóa của settings.types). */
export const NOTIFICATION_SETTING_TYPES = ['SEVERE_WEATHER', 'TEMPERATURE_ALERT', 'RAIN_ALERT', 'DAILY_SUMMARY', 'SYSTEM'];

/**
 * Phạm vi địa điểm nhận cảnh báo; nhãn = t(`account:preferences.notifications.scope.${code}`).
 * DEFAULT dùng defaultRegionCode của cài đặt (vị trí mặc định).
 */
export const NOTIFICATION_SCOPE = { FAVORITES: 'FAVORITES', DEFAULT: 'DEFAULT' };
export const NOTIFICATION_SCOPES = Object.values(NOTIFICATION_SCOPE);

/** Giá trị query status của GET /notifications (tab Tất cả / Chưa đọc). */
export const NOTIFICATION_STATUS = { ALL: 'all', UNREAD: 'unread' };

/** Bộ lọc loại "mọi loại" ở trang Thông báo (không gửi query type). */
export const NOTIFICATION_TYPE_ALL = '';

/** Giờ gửi bản tin sáng hiển thị trong cài đặt (lịch thật do service1 cấu hình). */
export const DAILY_SUMMARY_TIME = '06:30';

/**
 * Mặc định của backend cho tài khoản mới (spec thông báo, mục 1.1). Chỉ dùng để bù trường thiếu khi đọc
 * response GET /notifications/settings, không hiện thay cho cài đặt chưa tải được.
 * defaultRegionCode: mã tỉnh vị trí mặc định (phạm vi DEFAULT, bản tin sáng) - FE đồng bộ từ vị trí mặc định của trình
 * duyệt (PreferencesContext), xem NotificationContext.
 */
export const DEFAULT_NOTIFICATION_SETTINGS = {
  enabled: true,
  types: { SEVERE_WEATHER: true, TEMPERATURE_ALERT: true, RAIN_ALERT: true, DAILY_SUMMARY: false, SYSTEM: true },
  scope: 'FAVORITES',
  minLevel: 'WARNING',
  quietHours: { enabled: false, start: '22:00', end: '06:00' },
  defaultRegionCode: null,
};

/** Chu kỳ đếm thông báo chưa đọc (dừng khi tab trình duyệt bị ẩn, đếm lại ngay khi hiện lại). */
export const NOTIFICATION_POLL_MS = 60_000;

/** Số thông báo mới nhất trong bảng của chuông. */
export const NOTIFICATION_BELL_LIMIT = 8;

/** Số thông báo mỗi lần tải ở trang Thông báo ("Tải thêm"). */
export const NOTIFICATION_PAGE_SIZE = 20;

/** Số chưa đọc lớn hơn giá trị này thì huy hiệu hiện "<giá trị>+". */
export const NOTIFICATION_BADGE_MAX = 99;

/** Thông báo cũ hơn số ngày này hiện ngày giờ thay vì "x ngày trước". */
export const NOTIFICATION_RELATIVE_DAYS = 7;
