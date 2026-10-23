import { axiosClient } from '@/services/axiosClient';

/**
 * API quản trị (chỉ ADMIN; vai trò khác nhận 401 code error.forbidden kèm message đã dịch):
 * - authen-service `/auth/admin/**`: người dùng, thống kê, vai trò & quyền, nhật ký thao tác;
 * - service1 `/notifications/broadcast(s)`: thông báo hệ thống gửi tới mọi người dùng.
 * Danh sách phân trang trả `{ items, page, size, total }`. Lỗi được ném ra cho nơi gọi (getErrorMessage / adminErrorKind).
 */
const ADMIN = '/auth/admin';
const NOTIFICATIONS = '/notifications';

const unwrap = (res) => res.data?.data;
const userPath = (id) => `${ADMIN}/users/${encodeURIComponent(id)}`;

export const adminApi = {
  /** { total, byRole: { USER, RESEARCHER, ADMIN }, byStatus: { ACTIVE, LOCKED }, newLast7Days, activeLast24h } */
  stats: ({ signal } = {}) => axiosClient.get(`${ADMIN}/stats`, { signal }).then(unwrap),

  /**
   * params: { q, role, status, page, size, sort: 'field,asc|desc' } →
   * { items: [{ id, fullName, email, phone, organization, roles, status, emailVerified, phoneVerified, providers,
   * lastLoginAt, createdAt }], page, size, total }
   */
  listUsers: (params, { signal } = {}) => axiosClient.get(`${ADMIN}/users`, { params, signal }).then(unwrap),

  getUser: (id, { signal } = {}) => axiosClient.get(userPath(id), { signal }).then(unwrap),

  /** payload: { fullName, email?, phone?, organization?, roles, password } → user */
  createUser: (payload) => axiosClient.post(`${ADMIN}/users`, payload).then(unwrap),

  /** Không bỏ được ADMIN của chính mình; hệ thống phải còn ít nhất một ADMIN đang hoạt động. */
  updateRoles: (id, roles) => axiosClient.put(`${userPath(id)}/roles`, { roles }).then(unwrap),

  /** status: ACTIVE | LOCKED; khóa thì thu hồi mọi phiên đăng nhập của người đó. */
  updateStatus: (id, status, reason) => axiosClient.put(`${userPath(id)}/status`, { status, reason }).then(unwrap),

  /** Vai trò + số người + quyền của từng vai trò, kèm danh mục quyền { key, group }. */
  roles: ({ signal } = {}) => axiosClient.get(`${ADMIN}/roles`, { signal }).then(unwrap),

  /** params: { action, result, userId, q, from, to (ISO), page, size } → { items, page, size, total } */
  auditLogs: (params, { signal } = {}) => axiosClient.get(`${ADMIN}/audit-logs`, { params, signal }).then(unwrap),

  /** payload: { title, content, severity, link?, expiresInHours? } → { id, createdAt } */
  broadcast: (payload) => axiosClient.post(`${NOTIFICATIONS}/broadcast`, payload).then(unwrap),

  /** params: { page, size } → { items: [{ id, title, severity, createdAt, createdBy }], page, size, total } */
  broadcasts: (params, { signal } = {}) => axiosClient.get(`${NOTIFICATIONS}/broadcasts`, { params, signal }).then(unwrap),
};
