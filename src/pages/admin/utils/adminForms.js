import { PASSWORD_MIN_LENGTH } from '@/constants/validation';
import { isEmail, isPhone, validationError } from '@/utils/validators';

/** Lỗi riêng của form quản trị (namespace admin), cùng dạng { key, options } với validationError. */
const adminError = (key) => ({ key: `admin:${key}` });

/**
 * Tạo người dùng (POST /admin/users): họ tên bắt buộc, cần ít nhất email hoặc SĐT, ít nhất một vai trò,
 * mật khẩu theo cùng quy tắc với đăng ký. Trả về { field: { key, options } } (dịch lúc render).
 */
export function validateNewUser(form) {
  const errors = {};
  const email = form.email.trim();
  const phone = form.phone.trim();
  if (!form.fullName.trim()) errors.fullName = validationError('fullNameRequired');
  if (!email && !phone) errors.email = adminError('users.create.contactRequired');
  else if (email && !isEmail(email)) errors.email = validationError('emailInvalid');
  if (phone && !isPhone(phone)) errors.phone = validationError('phoneInvalid');
  if (!form.roles.length) errors.roles = adminError('users.create.rolesRequired');
  if (!form.password) errors.password = validationError('passwordRequired');
  else if (form.password.length < PASSWORD_MIN_LENGTH) errors.password = validationError('passwordMinLength', { count: PASSWORD_MIN_LENGTH });
  else if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) errors.password = validationError('passwordLettersDigits');
  if (form.confirmPassword !== form.password) errors.confirmPassword = validationError('passwordMismatch');
  return errors;
}

/** Thông báo hệ thống: tiêu đề, nội dung bắt buộc; liên kết (không bắt buộc) là đường dẫn trong ứng dụng: bắt đầu bằng "/", không có khoảng trắng. */
export function validateBroadcast(form) {
  const errors = {};
  if (!form.title.trim()) errors.title = adminError('broadcast.errors.titleRequired');
  if (!form.content.trim()) errors.content = adminError('broadcast.errors.contentRequired');
  const link = form.link.trim();
  if (link && !/^\/(?!\/)\S*$/.test(link)) errors.link = adminError('broadcast.errors.linkInvalid');
  return errors;
}
