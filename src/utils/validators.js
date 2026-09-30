export const VN_PHONE_REGEX = /^(\+?84|0)(3|5|7|8|9)\d{8}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const clean = (v) => (v || '').replace(/[\s.\-()]/g, '');

export const isPhone = (v) => VN_PHONE_REGEX.test(clean(v));
export const isEmail = (v) => EMAIL_REGEX.test((v || '').trim());

export function validateLogin({ identifier, password }) {
  const errors = {};
  if (!identifier?.trim()) errors.identifier = 'Vui lòng nhập email hoặc số điện thoại';
  else if (!isEmail(identifier) && !isPhone(identifier))
    errors.identifier = 'Email hoặc số điện thoại không hợp lệ';
  if (!password) errors.password = 'Vui lòng nhập mật khẩu';
  return errors;
}

export function validateRegister(form) {
  const errors = {};
  if (!form.fullName?.trim()) errors.fullName = 'Vui lòng nhập họ tên';
  if (!form.email?.trim()) errors.email = 'Vui lòng nhập email';
  else if (!isEmail(form.email)) errors.email = 'Email không hợp lệ';
  if (form.phone && !isPhone(form.phone)) errors.phone = 'Số điện thoại không hợp lệ';
  if (!form.password) errors.password = 'Vui lòng nhập mật khẩu';
  else if (form.password.length < 8) errors.password = 'Mật khẩu tối thiểu 8 ký tự';
  else if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password))
    errors.password = 'Mật khẩu phải chứa cả chữ và số';
  if (form.confirmPassword !== form.password) errors.confirmPassword = 'Mật khẩu nhập lại không khớp';
  if (!form.acceptTerms) errors.acceptTerms = 'Bạn cần đồng ý với điều khoản sử dụng';
  return errors;
}
