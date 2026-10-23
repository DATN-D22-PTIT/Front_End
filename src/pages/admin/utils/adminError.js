import { isForbiddenError, isTokenExpiredError } from '@/utils/apiError';

/**
 * Lỗi quyền của API quản trị: 'forbidden' (401 code error.forbidden, không phải quản trị viên), 'unauthorized' (401 khác hoặc
 * 403 token hết hạn, hết phiên), null (lỗi khác).
 */
export function accessErrorKind(error) {
  if (isForbiddenError(error)) return 'forbidden';
  if (isTokenExpiredError(error) || error?.response?.status === 401) return 'unauthorized';
  return null;
}
