import { ROUTES } from '@/constants/routes';

/**
 * Menu chính. labelKey: khóa dịch (namespace nav). roles: vai trò được vào (bỏ trống = ai cũng vào được).
 * requireAuth: cần đăng nhập.
 */
export const NAV_ITEMS = [
  { key: 'map', labelKey: 'nav:items.map', icon: 'pi pi-map', to: ROUTES.MAP },
  { key: 'forecast', labelKey: 'nav:items.forecast', icon: 'pi pi-sun', to: ROUTES.FORECAST },
  { key: 'news', labelKey: 'nav:items.news', icon: 'pi pi-book', to: ROUTES.NEWS },
  { key: 'simulation', labelKey: 'nav:items.simulation', icon: 'pi pi-sliders-h', to: ROUTES.SIMULATION, roles: ['RESEARCHER', 'ADMIN'] },
  { key: 'data', labelKey: 'nav:items.data', icon: 'pi pi-database', to: ROUTES.DATA, roles: ['RESEARCHER', 'ADMIN'] },
  { key: 'notifications', labelKey: 'nav:items.notifications', icon: 'pi pi-bell', to: ROUTES.NOTIFICATIONS, requireAuth: true },
  { key: 'account', labelKey: 'nav:items.account', icon: 'pi pi-user', to: ROUTES.ACCOUNT, requireAuth: true },
  { key: 'admin', labelKey: 'nav:items.admin', icon: 'pi pi-shield', to: ROUTES.ADMIN, roles: ['ADMIN'] },
];

export const ROLES = ['USER', 'RESEARCHER', 'ADMIN'];

/** Khóa dịch tên vai trò: t(roleLabelKey('ADMIN')). */
export const roleLabelKey = (role) => `nav:roles.${role}`;

const ROLE_PRIORITY = ['ADMIN', 'RESEARCHER', 'USER'];

/** Vai trò cao nhất của người dùng, dùng để hiển thị. */
export const primaryRole = (roles = []) => ROLE_PRIORITY.find((r) => roles.includes(r)) || 'USER';

export function canAccess(item, user) {
  if (item.roles) return !!user && item.roles.some((r) => user.roles.includes(r));
  if (item.requireAuth) return !!user;
  return true;
}
