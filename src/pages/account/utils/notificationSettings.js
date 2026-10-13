import { TIME_HHMM_REGEX } from '@/constants/validation';
import { NOTIFICATION_SETTING_TYPES } from '@/constants/notifications';
import { validationError } from '@/utils/validators';

/** Cài đặt thông báo với thứ tự khóa cố định (so sánh bản nháp với bản đã lưu, body gửi PUT). */
export const canonicalSettings = (s) => ({
  enabled: Boolean(s.enabled),
  types: Object.fromEntries(NOTIFICATION_SETTING_TYPES.map((type) => [type, Boolean(s.types?.[type])])),
  scope: s.scope,
  minLevel: s.minLevel,
  quietHours: { enabled: Boolean(s.quietHours?.enabled), start: s.quietHours?.start || '', end: s.quietHours?.end || '' },
});

export const sameSettings = (a, b) => JSON.stringify(canonicalSettings(a)) === JSON.stringify(canonicalSettings(b));

/**
 * Kiểm tra giờ yên lặng khi đang bật: đủ HH:mm và giờ bắt đầu khác giờ kết thúc (khung qua nửa đêm như 22:00–06:00 hợp lệ).
 * @returns { quietHours: lỗi { key, options } | null, valid }
 */
export function validateNotificationSettings(s) {
  const q = s.quietHours || {};
  let quietHours = null;
  if (q.enabled) {
    if (!TIME_HHMM_REGEX.test(q.start || '') || !TIME_HHMM_REGEX.test(q.end || '')) quietHours = validationError('quietHoursRequired');
    else if (q.start === q.end) quietHours = validationError('quietHoursSame');
  }
  return { quietHours, valid: !quietHours };
}

/**
 * Body gửi PUT /notifications/settings. Giờ yên lặng đang tắt mà ô giờ bị xóa dở thì gửi lại giờ đã lưu
 * (backend luôn kiểm tra định dạng HH:mm).
 */
export function toSettingsPayload(draft, saved) {
  const body = canonicalSettings(draft);
  const q = body.quietHours;
  if (!q.enabled && (!TIME_HHMM_REGEX.test(q.start) || !TIME_HHMM_REGEX.test(q.end))) {
    body.quietHours = { ...q, start: saved.quietHours.start, end: saved.quietHours.end };
  }
  return body;
}
