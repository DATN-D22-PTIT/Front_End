import { ROLES } from '@/constants/navigation';
import { PERMISSION_GROUP_ORDER } from '../constants/admin';

/**
 * Mã quyền / nhóm quyền của backend → khóa con trong admin:permissions.items / admin:permissions.groups:
 * 'map.view' | 'MAP_VIEW' | 'map-view' → 'mapView'; mã đã ở dạng camelCase giữ nguyên.
 */
export function camelKey(code) {
  const parts = String(code ?? '')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((p) => (p === p.toUpperCase() ? p.toLowerCase() : p));
  if (!parts.length) return '';
  const [head, ...rest] = parts;
  return head.charAt(0).toLowerCase() + head.slice(1) + rest.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('');
}

/** Nhãn quyền / nhóm quyền theo ngôn ngữ hiện tại; mã chưa có bản dịch thì hiện mã gốc. */
export const permissionLabel = (t, key) => t(`admin:permissions.items.${camelKey(key)}`, { defaultValue: key });
export const permissionGroupLabel = (t, group) => t(`admin:permissions.groups.${camelKey(group)}`, { defaultValue: group });

/** Nhóm của một mã quyền khi backend không gửi danh mục: phần trước dấu chấm / gạch dưới đầu tiên. */
const groupOf = (key) => String(key).split(/[._:-]/)[0];

const roleOrder = (role) => {
  const i = ROLES.indexOf(role);
  return i < 0 ? ROLES.length : i;
};

/**
 * Chuẩn hóa response GET /admin/roles. Nhận { roles: [...], permissions: [...] } hoặc chỉ mảng vai trò.
 * @returns { roles: [{ role, userCount, permissions: Set }] (theo thứ tự ROLES), catalog: [{ key, group }] }
 */
export function normalizeRoles(data) {
  const list = Array.isArray(data) ? data : Array.isArray(data?.roles) ? data.roles : [];
  const roles = list
    .filter((r) => r?.role)
    .map((r) => ({ role: r.role, userCount: r.userCount ?? 0, permissions: new Set(r.permissions ?? []) }))
    .sort((a, b) => roleOrder(a.role) - roleOrder(b.role));
  let catalog = (Array.isArray(data?.permissions) ? data.permissions : [])
    .map((p) => (typeof p === 'string' ? { key: p, group: groupOf(p) } : p))
    .filter((p) => p?.key);
  if (!catalog.length) {
    const keys = [...new Set(roles.flatMap((r) => [...r.permissions]))];
    catalog = keys.map((key) => ({ key, group: groupOf(key) }));
  }
  return { roles, catalog };
}

/** Danh mục quyền theo nhóm, nhóm xếp theo PERMISSION_GROUP_ORDER (nhóm lạ xếp cuối theo thứ tự xuất hiện). */
export function groupPermissions(catalog) {
  const groups = [];
  catalog.forEach((p) => {
    const group = p.group || '';
    let g = groups.find((x) => x.group === group);
    if (!g) {
      g = { group, items: [] };
      groups.push(g);
    }
    g.items.push(p);
  });
  const rank = (group) => {
    const i = PERMISSION_GROUP_ORDER.indexOf(camelKey(group));
    return i < 0 ? PERMISSION_GROUP_ORDER.length : i;
  };
  return groups.map((g, i) => ({ ...g, i })).sort((a, b) => rank(a.group) - rank(b.group) || a.i - b.i);
}
