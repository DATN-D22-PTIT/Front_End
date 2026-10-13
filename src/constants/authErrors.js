/**
 * Quy ước mã lỗi xác thực của backend: access token HẾT HẠN -> 403 với một trong các mã dưới đây (gateway hoặc service tự kiểm
 * tra token); thiếu / sai token -> 401. Cả hai trường hợp axiosClient đều làm mới token rồi gọi lại request.
 */
export const TOKEN_EXPIRED_CODES = ['gateway.token.expired', 'auth.token.expired'];
