import { axiosClient } from '@/services/axiosClient';
import { ENV } from '@/config/env';

// Các API công khai không cần tự refresh token khi nhận 401.
const PUBLIC = { skipAuthRefresh: true };

/** Đường dẫn (sau API_BASE_URL) bắt đầu đăng nhập SSO: <path>/{google|microsoft}. */
export const OAUTH2_AUTHORIZATION_PATH = '/auth/oauth2/authorization';

/** authorizationPath đầy đủ của một nhà cung cấp, cùng dạng với GET /auth/providers trả về. */
export const oauth2AuthorizationPath = (providerId) => `${ENV.API_BASE_URL}${OAUTH2_AUTHORIZATION_PATH}/${providerId}`;

const unwrap = (res) => res.data.data;

export const authApi = {
  login: (identifier, password) =>
    axiosClient.post('/auth/login', { identifier, password }, PUBLIC).then(unwrap),

  register: (payload) => axiosClient.post('/auth/register', payload, PUBLIC).then(unwrap),

  sendOtp: (phone) => axiosClient.post('/auth/otp/send', { phone }, PUBLIC).then(unwrap),

  verifyOtp: (phone, code, fullName) =>
    axiosClient.post('/auth/otp/verify', { phone, code, fullName }, PUBLIC).then(unwrap),

  logout: (refreshToken) => axiosClient.post('/auth/logout', { refreshToken }, PUBLIC),

  me: () => axiosClient.get('/auth/me').then(unwrap),

  updateProfile: (payload) => axiosClient.put('/auth/me', payload).then(unwrap),

  changePassword: (payload) => axiosClient.post('/auth/change-password', payload).then(unwrap),

  /**
   * Nhật ký thao tác của chính người dùng (UC6.6). params: { action, from, to (ISO), page, size } →
   * { items: [{ id, userId, userName, action, targetEntity, targetId, targetName, result, errorCode, before, after,
   * ipAddress, userAgent, createdAt }], page, size, total } (cùng dạng với nhật ký của trang Quản trị).
   */
  myAuditLogs: (params, { signal } = {}) => axiosClient.get('/auth/me/audit-logs', { params, signal }).then(unwrap),

  providers: () => axiosClient.get('/auth/providers', PUBLIC).then(unwrap),

  /** Chuyển trình duyệt sang trang đăng nhập Google/Microsoft (qua api-gateway). */
  redirectToProvider: (authorizationPath) => {
    window.location.href = `${ENV.GATEWAY_URL}${authorizationPath}`;
  },
};
