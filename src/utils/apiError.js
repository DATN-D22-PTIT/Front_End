import i18n from '@/locales/i18n';
import { TOKEN_EXPIRED_CODES } from '@/constants/authErrors';

// Thông báo dự phòng theo HTTP status khi backend không trả message.
const STATUS_KEYS = {
  400: 'errors:status.badRequest',
  401: 'common:errors.sessionExpired',
  403: 'common:errors.forbidden',
  404: 'errors:status.notFound',
  409: 'errors:status.conflict',
  413: 'errors:status.payloadTooLarge',
  422: 'errors:status.validation',
  429: 'errors:status.tooManyRequests',
  502: 'errors:status.unavailable',
  503: 'errors:status.unavailable',
  504: 'common:errors.timeout',
};

const statusKey = (status) => STATUS_KEYS[status] || (status >= 500 ? 'common:errors.server' : null);

/**
 * Lấy thông báo lỗi dễ đọc từ lỗi axios.
 * Backend trả { code, message } với message đã dịch theo Accept-Language nên ưu tiên dùng message;
 * nếu không có thì dùng fallback (đã dịch) của nơi gọi, rồi tới thông báo theo HTTP status.
 */
export function getErrorMessage(error, fallback) {
  if (error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT') return i18n.t('common:errors.timeout');
  if (!error?.response) {
    // Lỗi axios không có response = không tới được máy chủ; lỗi khác (lỗi JS) dùng thông báo chung.
    return error?.isAxiosError || error?.request ? i18n.t('common:errors.network') : fallback || i18n.t('common:errors.unknown');
  }
  const { status, data } = error.response;
  if (typeof data?.message === 'string' && data.message.trim()) return data.message;
  if (fallback) return fallback;
  const key = statusKey(status);
  return i18n.t(key || 'common:errors.unknown');
}

/** true nếu lỗi axios là access token hết hạn (403 + mã TOKEN_EXPIRED_CODES), khác với 403 không có quyền. */
export function isTokenExpiredError(error) {
  return error?.response?.status === 403 && TOKEN_EXPIRED_CODES.includes(error.response.data?.code);
}

/** Lỗi validate theo từng field do backend trả về: { email: '...', password: '...' } */
export function getFieldErrors(error) {
  return error?.response?.data?.errors || {};
}
