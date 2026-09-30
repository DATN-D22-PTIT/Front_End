import { ROUTES } from '@/constants/routes';

/**
 * Menu chính. roles: vai trò được vào (bỏ trống = ai cũng vào được).
 * requireAuth: cần đăng nhập.
 */
export const NAV_ITEMS = [
  { key: 'map', label: 'Bản đồ', icon: 'pi pi-map', to: ROUTES.MAP },
  { key: 'forecast', label: 'Dự báo', icon: 'pi pi-sun', to: ROUTES.FORECAST },
  { key: 'simulation', label: 'Mô phỏng', icon: 'pi pi-sliders-h', to: ROUTES.SIMULATION, roles: ['RESEARCHER', 'ADMIN'] },
  { key: 'data', label: 'Dữ liệu & AI', icon: 'pi pi-database', to: ROUTES.DATA, roles: ['RESEARCHER', 'ADMIN'] },
  { key: 'notifications', label: 'Thông báo', icon: 'pi pi-bell', to: ROUTES.NOTIFICATIONS, requireAuth: true },
  { key: 'account', label: 'Tài khoản', icon: 'pi pi-user', to: ROUTES.ACCOUNT, requireAuth: true },
  { key: 'admin', label: 'Quản trị', icon: 'pi pi-shield', to: ROUTES.ADMIN, roles: ['ADMIN'] },
];

export const ROLE_LABELS = {
  USER: 'Người dùng',
  RESEARCHER: 'Nhà nghiên cứu',
  ADMIN: 'Quản trị viên',
};

const ROLE_PRIORITY = ['ADMIN', 'RESEARCHER', 'USER'];

/** Vai trò cao nhất của người dùng, dùng để hiển thị. */
export const primaryRole = (roles = []) => ROLE_PRIORITY.find((r) => roles.includes(r)) || 'USER';

export function canAccess(item, user) {
  if (item.roles) return !!user && item.roles.some((r) => user.roles.includes(r));
  if (item.requireAuth) return !!user;
  return true;
}
