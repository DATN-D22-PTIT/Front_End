import { isTokenExpiredError } from '@/utils/apiError';

/**
 * Lỗi quyền của API quản trị: 'forbidden' (403, không phải quản trị viên), 'unauthorized' (401 hoặc 403 token hết hạn, hết
 * phiên), null (lỗi khác).
 */
export function accessErrorKind(error) {
  const status = error?.response?.status;
  if (isTokenExpiredError(error)) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 401) return 'unauthorized';
  return null;
}
