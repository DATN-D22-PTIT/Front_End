import {
  DEFAULT_NOTIFICATION_SETTINGS,
  NOTIFICATION_BADGE_MAX,
  NOTIFICATION_FALLBACK_ICON,
  NOTIFICATION_RELATIVE_DAYS,
  NOTIFICATION_SEVERITIES,
  NOTIFICATION_TYPES,
  SEVERITY_TONE,
} from '@/constants/notifications';
import { formatDateTime, timeAgo } from '@/utils/format';

/** Thông báo từ API với các trường luôn có giá trị (thiếu severity coi như INFO, isRead luôn là boolean). */
export const normalizeNotification = (n) => ({
  ...n,
  severity: NOTIFICATION_SEVERITIES.includes(n?.severity) ? n.severity : 'INFO',
  isRead: Boolean(n?.isRead),
});

/** Cài đặt từ API, bù trường thiếu bằng mặc định của backend (defaultRegionCode rỗng -> null). */
export const normalizeSettings = (s) => ({
  ...DEFAULT_NOTIFICATION_SETTINGS,
  ...s,
  types: { ...DEFAULT_NOTIFICATION_SETTINGS.types, ...s?.types },
  quietHours: { ...DEFAULT_NOTIFICATION_SETTINGS.quietHours, ...s?.quietHours },
  defaultRegionCode: s?.defaultRegionCode || null,
});

/** Body PUT /notifications/settings: chỉ các trường của hợp đồng API (bỏ trường thừa server có thể trả thêm). */
export const settingsBody = (s) => ({
  enabled: Boolean(s.enabled),
  types: { ...s.types },
  scope: s.scope,
  minLevel: s.minLevel,
  quietHours: { enabled: Boolean(s.quietHours?.enabled), start: s.quietHours?.start, end: s.quietHours?.end },
  defaultRegionCode: s.defaultRegionCode || null,
});

export const notificationIcon = (type) => NOTIFICATION_TYPES[type]?.icon || NOTIFICATION_FALLBACK_ICON;

export const severityTone = (severity) => SEVERITY_TONE[severity] || SEVERITY_TONE.INFO;

/** Chữ của huy hiệu số chưa đọc, vd. 5 -> "5", 140 -> "99+". */
export const badgeText = (count) => (count > NOTIFICATION_BADGE_MAX ? `${NOTIFICATION_BADGE_MAX}+` : String(count));

const toDate = (iso) => {
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? d : null;
};

/** Thời điểm tạo dạng tương đối ("12 phút trước"); cũ hơn NOTIFICATION_RELATIVE_DAYS ngày thì hiện ngày giờ. */
export function notificationTime(createdAt, now = Date.now()) {
  const d = toDate(createdAt);
  if (!d) return '';
  const minutes = Math.max(0, Math.floor((now - d.getTime()) / 60000));
  return minutes < NOTIFICATION_RELATIVE_DAYS * 1440 ? timeAgo(minutes) : formatDateTime(d);
}

/** Ngày giờ đầy đủ (title khi rê chuột lên thời gian tương đối). */
export const notificationDateTime = (createdAt) => {
  const d = toDate(createdAt);
  return d ? formatDateTime(d) : '';
};

/**
 * Đích của link thông báo: đường dẫn trong ứng dụng ("/forecast?region=01") -> { internal },
 * địa chỉ http(s) đầy đủ (thông báo hệ thống của quản trị viên) -> { external }; còn lại (trống, "//...", javascript:...) -> null.
 */
export function notificationTarget(link) {
  const value = typeof link === 'string' ? link.trim() : '';
  if (!value) return null;
  if (value.startsWith('/') && !value.startsWith('//')) return { internal: value };
  try {
    const url = new URL(value);
    if (url.protocol === 'http:' || url.protocol === 'https:') {
      // Cùng origin: điều hướng trong ứng dụng, không mở tab mới.
      return url.origin === window.location.origin ? { internal: `${url.pathname}${url.search}${url.hash}` } : { external: url.href };
    }
  } catch {
    // Không phải URL hợp lệ.
  }
  return null;
}
