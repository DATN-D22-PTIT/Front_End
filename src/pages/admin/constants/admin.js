/**
 * Hằng số trang Quản trị. Nhãn lưu dưới dạng khóa dịch (namespace admin), dịch lúc render.
 * Mã (vai trò, trạng thái, hành động, mức thông báo) khớp enum của authen-service / service1.
 */

/** Thẻ của trang (?tab=<key>), nhãn = t(`admin:tabs.${key}`); thẻ đầu tiên là mặc định. */
export const ADMIN_TABS = ['users', 'roles', 'audit', 'broadcast'];

/** Giá trị "Tất cả" của các ô lọc (Dropdown coi chuỗi rỗng là chưa chọn nên không dùng ''); không gửi lên API. */
export const FILTER_ALL = '__all';

/** Trạng thái tài khoản. */
export const USER_STATUS = {
  ACTIVE: { labelKey: 'admin:userStatus.ACTIVE', tone: 'success' },
  LOCKED: { labelKey: 'admin:userStatus.LOCKED', tone: 'danger' },
};

/** Thẻ thống kê (GET /admin/stats): path = đường dẫn tới số trong response, nhãn = t(`admin:stats.${key}`). */
export const ADMIN_STAT_CARDS = [
  { key: 'total', icon: 'pi pi-users', tone: 'brand', path: ['total'] },
  { key: 'active', icon: 'pi pi-check-circle', tone: 'success', path: ['byStatus', 'ACTIVE'] },
  { key: 'locked', icon: 'pi pi-lock', tone: 'danger', path: ['byStatus', 'LOCKED'] },
  { key: 'newLast7Days', icon: 'pi pi-user-plus', tone: 'info', path: ['newLast7Days'] },
  { key: 'activeLast24h', icon: 'pi pi-clock', tone: 'warning', path: ['activeLast24h'] },
];

/** Tông màu nhãn vai trò. */
export const ROLE_TONE = { ADMIN: 'danger', RESEARCHER: 'info', USER: 'neutral' };

/** Nhà cung cấp đăng nhập liên kết (tên thương hiệu, không dịch). */
export const PROVIDERS = {
  GOOGLE: { name: 'Google', icon: 'pi pi-google' },
  MICROSOFT: { name: 'Microsoft', icon: 'pi pi-microsoft' },
};

/** Kết quả thao tác trong nhật ký. */
export const AUDIT_RESULT = {
  SUCCESS: { labelKey: 'admin:auditResult.SUCCESS', tone: 'success' },
  FAILURE: { labelKey: 'admin:auditResult.FAILURE', tone: 'danger' },
};

/** Hành động được ghi nhật ký (enum AuditAction của authen-service); nhãn = t(`admin:auditActions.${code}`). */
export const AUDIT_ACTIONS = [
  'LOGIN',
  'LOGOUT',
  'REGISTER',
  'PASSWORD_CHANGE',
  'ROLE_CHANGE',
  'USER_LOCK',
  'USER_UNLOCK',
  'USER_CREATE',
  'PROFILE_UPDATE',
];

/** Mã lỗi của POST /admin/users → ô hiện lỗi (message của backend đã dịch theo Accept-Language). */
export const CREATE_USER_ERROR_FIELDS = {
  'auth.email.exists': 'email',
  'auth.phone.exists': 'phone',
  'admin.user.identifierRequired': 'email',
};

/** Mức thông báo hệ thống; tone: tông màu Pill / nút chọn. */
export const BROADCAST_SEVERITY = {
  INFO: { labelKey: 'admin:broadcast.severity.INFO', tone: 'info', icon: 'pi pi-info-circle' },
  WARNING: { labelKey: 'admin:broadcast.severity.WARNING', tone: 'warning', icon: 'pi pi-exclamation-triangle' },
  DANGER: { labelKey: 'admin:broadcast.severity.DANGER', tone: 'danger', icon: 'pi pi-exclamation-circle' },
};

/**
 * Biểu mẫu gửi thông báo hệ thống: giới hạn độ dài (khớp app.notification.broadcast.* của service1), thời hạn (giờ) cho
 * chọn và mặc định (= default-expires-in-hours của service1).
 */
export const BROADCAST_FORM = {
  TITLE_MAX: 200,
  CONTENT_MAX: 2000,
  LINK_MAX: 500,
  EXPIRY_HOURS: [6, 12, 24, 48, 72, 168, 336],
  DEFAULT_EXPIRY_HOURS: 72,
  DEFAULT_SEVERITY: 'INFO',
};

/** Phân trang bảng (khớp size mặc định của API = 20). */
export const ADMIN_PAGE = {
  SIZE: 20,
  SIZES: [10, 20, 50],
};

/** Sắp xếp danh sách người dùng: trường của API theo field của cột, mặc định mới tạo trước. */
export const USER_SORT = {
  FIELDS: { fullName: 'fullName', lastLoginAt: 'lastLoginAt', createdAt: 'createdAt' },
  DEFAULT_FIELD: 'createdAt',
  DEFAULT_ORDER: -1,
};

/** Độ dài tối đa của lý do khóa / mở khóa tài khoản. */
export const USER_STATUS_REASON_MAX = 300;

/** Chờ người dùng ngừng gõ (ms) rồi mới tìm kiếm. */
export const SEARCH_DEBOUNCE_MS = 400;

/** Quản trị viên không được tự bỏ vai trò này / tự khóa tài khoản của mình. */
export const ADMIN_ROLE = 'ADMIN';

/** Nhóm quyền theo thứ tự hiển thị trong ma trận (nhóm lạ xếp cuối). */
export const PERMISSION_GROUP_ORDER = ['mapForecast', 'personal', 'simulation', 'dataAi', 'admin'];

/** Cột "Khách" (chưa đăng nhập) của ma trận quyền: quyền có guest = true. */
export const GUEST_ROLE = 'GUEST';

/** Trường trong before / after của nhật ký có giá trị là mã cần dịch: field → tiền tố khóa dịch của giá trị. */
export const AUDIT_VALUE_KEYS = {
  method: 'admin:loginMethods',
  status: 'admin:userStatus',
  roles: 'nav:roles',
};
