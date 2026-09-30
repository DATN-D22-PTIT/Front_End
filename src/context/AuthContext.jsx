import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { authApi } from '@/services/authApi';
import { AUTH_LOGOUT_EVENT } from '@/services/axiosClient';
import { tokenStorage } from '@/services/tokenStorage';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);

  // Khôi phục phiên đăng nhập khi tải lại trang.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (tokenStorage.getAccessToken() || tokenStorage.getRefreshToken()) {
        try {
          const me = await authApi.me();
          if (!cancelled) setUser(me);
        } catch {
          tokenStorage.clear();
        }
      }
      if (!cancelled) setInitializing(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // axiosClient phát sự kiện khi refresh token thất bại.
  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener(AUTH_LOGOUT_EVENT, onLogout);
    return () => window.removeEventListener(AUTH_LOGOUT_EVENT, onLogout);
  }, []);

  const applyAuth = useCallback((auth) => {
    tokenStorage.save(auth);
    setUser(auth.user);
    return auth.user;
  }, []);

  const login = useCallback(
    async (identifier, password) => applyAuth(await authApi.login(identifier, password)),
    [applyAuth],
  );

  const register = useCallback(async (payload) => applyAuth(await authApi.register(payload)), [applyAuth]);

  const loginWithOtp = useCallback(
    async (phone, code, fullName) => applyAuth(await authApi.verifyOtp(phone, code, fullName)),
    [applyAuth],
  );

  /** Nhận token từ URL sau khi đăng nhập Google / Microsoft. */
  const completeOAuthLogin = useCallback(async ({ accessToken, refreshToken }) => {
    tokenStorage.save({ accessToken, refreshToken });
    const me = await authApi.me();
    setUser(me);
    return me;
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const me = await authApi.updateProfile(payload);
    setUser(me);
    return me;
  }, []);

  /** Đổi mật khẩu: backend thu hồi phiên cũ và trả cặp token mới. */
  const changePassword = useCallback(async (payload) => applyAuth(await authApi.changePassword(payload)), [applyAuth]);

  const refreshProfile = useCallback(async () => {
    const me = await authApi.me();
    setUser(me);
    return me;
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = tokenStorage.getRefreshToken();
    try {
      if (refreshToken) await authApi.logout(refreshToken);
    } catch {
      // Bỏ qua lỗi mạng, vẫn xóa phiên ở client.
    }
    tokenStorage.clear();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: !!user,
      initializing,
      login,
      register,
      loginWithOtp,
      completeOAuthLogin,
      refreshProfile,
      updateProfile,
      changePassword,
      logout,
    }),
    [user, initializing, login, register, loginWithOtp, completeOAuthLogin, refreshProfile, updateProfile, changePassword, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
