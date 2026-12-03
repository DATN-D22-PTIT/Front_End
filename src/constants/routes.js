export const ROUTES = {
  MAP: '/',
  FORECAST: '/forecast',
  NEWS: '/news',
  SIMULATION: '/simulation',
  DATA: '/data',
  NOTIFICATIONS: '/notifications',
  ACCOUNT: '/account',
  ADMIN: '/admin',
  LOGIN: '/login',
  REGISTER: '/register',
  OAUTH2_CALLBACK: '/oauth2/callback',
};

/** Tên query param trên URL của ứng dụng. */
export const QUERY_PARAMS = {
  /** Mã tỉnh/thành (trang Dự báo, Mô phỏng). */
  REGION: 'region',
  /** Tab đang mở (trang Tài khoản). */
  TAB: 'tab',
  /** Xem trước một pha nền trời: ?sky=dawn|day|sunset|dusk|night (ThemeContext). */
  SKY: 'sky',
};

/** Tham số trong fragment (#...) mà api-gateway trả về sau đăng nhập SSO. */
export const OAUTH2_CALLBACK_PARAMS = {
  ACCESS_TOKEN: 'access_token',
  REFRESH_TOKEN: 'refresh_token',
  PROVIDER: 'provider',
  ERROR: 'error',
  ERROR_CODE: 'error_code',
};

/** Ghép route với query param, vd. withQuery(ROUTES.ACCOUNT, { tab: 'preferences' }) -> '/account?tab=preferences'. */
export const withQuery = (route, params) => `${route}?${new URLSearchParams(params)}`;

/** Route kèm mã tỉnh, vd. withRegion(ROUTES.FORECAST, '01') -> '/forecast?region=01'. */
export const withRegion = (route, code) => withQuery(route, { [QUERY_PARAMS.REGION]: code });
