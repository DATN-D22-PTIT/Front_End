/**
 * Quy ước mã lỗi xác thực của backend: 403 CHỈ khi access token HẾT HẠN (một trong TOKEN_EXPIRED_CODES, gateway hoặc service tự
 * kiểm tra token) -> axiosClient làm mới token rồi gọi lại. Mọi lỗi xác thực / phân quyền khác là 401, phân biệt bằng code:
 * thiếu / sai token (làm mới token), không đủ quyền FORBIDDEN_CODE (không làm mới), tài khoản bị khóa ACCOUNT_LOCKED_CODE.
 */
export const TOKEN_EXPIRED_CODES = ['gateway.token.expired', 'auth.token.expired'];

/** 401 khi đã đăng nhập nhưng không đủ quyền (sai vai trò / không phải chủ sở hữu). */
export const FORBIDDEN_CODE = 'error.forbidden';

/** 401 khi tài khoản bị khóa (đăng nhập, làm mới token...). */
export const ACCOUNT_LOCKED_CODE = 'auth.account.locked';

/** Lỗi 401 không phải do token (làm mới token cũng không hết lỗi). */
export const NO_REFRESH_CODES = [FORBIDDEN_CODE, ACCOUNT_LOCKED_CODE];
