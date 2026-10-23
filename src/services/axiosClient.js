import axios from 'axios';
import { ENV } from '@/config/env';
import { tokenStorage } from '@/services/tokenStorage';
import i18n from '@/locales/i18n';
import { isNonTokenAuthError, isTokenExpiredError } from '@/utils/apiError';

export const AUTH_LOGOUT_EVENT = 'auth:logout';

export const axiosClient = axios.create({
  baseURL: ENV.API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

axiosClient.interceptors.request.use((config) => {
  // Backend trả message theo ngôn ngữ giao diện.
  config.headers['Accept-Language'] = i18n.resolvedLanguage || i18n.language;
  const token = tokenStorage.getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Nhiều request cùng bị 401 / token hết hạn chỉ gọi refresh 1 lần.
let refreshPromise = null;

function refreshTokens() {
  if (!refreshPromise) {
    refreshPromise = axios
      .post(`${ENV.API_BASE_URL}/auth/refresh`, { refreshToken: tokenStorage.getRefreshToken() })
      .then((res) => {
        const data = res.data.data;
        tokenStorage.save(data);
        return data;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

axiosClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    // Quy ước: 403 chỉ khi token hết hạn (gateway.token.expired / auth.token.expired); thiếu / sai token -> 401. Cả hai đều thử
    // làm mới token. 401 không do token (error.forbidden: không đủ quyền; auth.account.locked) thì trả lỗi luôn.
    const expired = isTokenExpiredError(error);
    const authFailed = (error.response?.status === 401 && !isNonTokenAuthError(error)) || expired;
    if (!authFailed || !original || original._retry || original.skipAuthRefresh) {
      return Promise.reject(error);
    }
    original._retry = true;

    // Hết phiên hẳn (không làm mới được): đăng xuất rồi gọi lại một lần như khách để trang public (bản đồ, dự báo) vẫn chạy;
    // endpoint cần đăng nhập sẽ trả 401.
    const endSession = (cause) => {
      tokenStorage.clear();
      window.dispatchEvent(new Event(AUTH_LOGOUT_EVENT));
      if (expired) {
        delete original.headers.Authorization;
        return axiosClient(original);
      }
      return Promise.reject(cause);
    };

    if (!tokenStorage.getRefreshToken()) {
      return expired ? endSession(error) : Promise.reject(error);
    }
    try {
      const data = await refreshTokens();
      original.headers.Authorization = `Bearer ${data.accessToken}`;
      return axiosClient(original);
    } catch (refreshError) {
      return endSession(refreshError);
    }
  },
);
