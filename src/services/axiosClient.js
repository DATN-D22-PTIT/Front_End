import axios from 'axios';
import { ENV } from '@/config/env';
import { tokenStorage } from '@/services/tokenStorage';
import i18n from '@/locales/i18n';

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

// Nhiều request cùng bị 401 chỉ gọi refresh 1 lần.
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
    const canRefresh =
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !original.skipAuthRefresh &&
      tokenStorage.getRefreshToken();

    if (!canRefresh) {
      return Promise.reject(error);
    }

    original._retry = true;
    try {
      const data = await refreshTokens();
      original.headers.Authorization = `Bearer ${data.accessToken}`;
      return axiosClient(original);
    } catch (refreshError) {
      tokenStorage.clear();
      window.dispatchEvent(new Event(AUTH_LOGOUT_EVENT));
      return Promise.reject(refreshError);
    }
  },
);
