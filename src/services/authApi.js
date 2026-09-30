import axiosClient from '@/services/axiosClient';
import { ENV } from '@/config/env';

// Các API công khai không cần tự refresh token khi nhận 401.
const PUBLIC = { skipAuthRefresh: true };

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

  providers: () => axiosClient.get('/auth/providers', PUBLIC).then(unwrap),

  /** Chuyển trình duyệt sang trang đăng nhập Google/Microsoft (qua api-gateway). */
  redirectToProvider: (authorizationPath) => {
    window.location.href = `${ENV.GATEWAY_URL}${authorizationPath}`;
  },
};
