import { AUDIT_VALUE_KEYS } from '../constants/admin';

/**
 * Giá trị trong before / after của nhật ký ở dạng chữ gọn theo ngôn ngữ hiện tại: mã đã biết (cách đăng nhập, trạng thái,
 * vai trò) dịch theo AUDIT_VALUE_KEYS, đúng / sai → Có / Không, mảng nối bằng dấu phẩy, object dạng JSON.
 */
export function auditValueText(t, field, value) {
  if (value == null || value === '') return '-';
  if (Array.isArray(value)) return value.map((v) => auditValueText(t, field, v)).join(', ');
  if (typeof value === 'boolean') return t(value ? 'common:state.yes' : 'common:state.no');
  if (typeof value === 'object') return JSON.stringify(value);
  const prefix = AUDIT_VALUE_KEYS[field];
  return prefix ? t(`${prefix}.${value}`, { defaultValue: String(value) }) : String(value);
}

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

/**
 * Chi tiết gọn của một bản ghi nhật ký từ before / after (object theo trường):
 * [{ field, before, after, changed }] — changed = có cả before lẫn after (vd. đổi vai trò, khóa tài khoản), còn lại là
 * thông tin kèm theo (vd. cách đăng nhập). Trường giống nhau ở before và after bị bỏ qua.
 */
export function auditChanges(log) {
  const b = isObj(log?.before) ? log.before : {};
  const a = isObj(log?.after) ? log.after : {};
  const hasBefore = isObj(log?.before);
  return [...new Set([...Object.keys(b), ...Object.keys(a)])]
    .filter((field) => JSON.stringify(b[field]) !== JSON.stringify(a[field]))
    .map((field) => ({ field, before: b[field], after: a[field], changed: hasBefore && field in b && field in a }));
}

/** Khoảng ngày của Calendar (selectionMode="range") → { from, to } ISO; to = cuối ngày được chọn (giờ địa phương). */
export function dateRangeParams(range) {
  const [from, to] = range || [];
  if (!from) return {};
  const end = new Date(to || from);
  end.setHours(23, 59, 59, 999);
  const start = new Date(from);
  start.setHours(0, 0, 0, 0);
  return { from: start.toISOString(), to: end.toISOString() };
}
