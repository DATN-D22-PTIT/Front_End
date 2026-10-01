import { EMAIL_REGEX, PASSWORD_MIN_LENGTH, VN_PHONE_REGEX } from '@/constants/validation';

const clean = (v) => (v || '').replace(/[\s.\-()]/g, '');

export const isPhone = (v) => VN_PHONE_REGEX.test(clean(v));
export const isEmail = (v) => EMAIL_REGEX.test((v || '').trim());

/**
 * Lỗi validate dạng khóa i18n { key, options } (namespace validation), KHÔNG dịch sẵn:
 * form lưu khóa và dịch lúc render (fieldErrorText) để đổi ngôn ngữ thì thông báo đổi theo.
 */
export const validationError = (key, options) => ({ key: `validation:${key}`, options });

/**
 * Chữ hiển thị của một lỗi field: lỗi validate phía client ({ key, options }) dịch bằng t lúc render,
 * lỗi backend (chuỗi đã dịch theo Accept-Language) giữ nguyên.
 */
export const fieldErrorText = (error, t) => (error && typeof error === 'object' ? t(error.key, error.options) : error);

export function validateLogin({ identifier, password }) {
  const errors = {};
  if (!identifier?.trim()) errors.identifier = validationError('identifierRequired');
  else if (!isEmail(identifier) && !isPhone(identifier)) errors.identifier = validationError('identifierInvalid');
  if (!password) errors.password = validationError('passwordRequired');
  return errors;
}

export function validateRegister(form) {
  const errors = {};
  if (!form.fullName?.trim()) errors.fullName = validationError('fullNameRequired');
  if (!form.email?.trim()) errors.email = validationError('emailRequired');
  else if (!isEmail(form.email)) errors.email = validationError('emailInvalid');
  if (form.phone && !isPhone(form.phone)) errors.phone = validationError('phoneInvalid');
  if (!form.password) errors.password = validationError('passwordRequired');
  else if (form.password.length < PASSWORD_MIN_LENGTH) errors.password = validationError('passwordMinLength', { count: PASSWORD_MIN_LENGTH });
  else if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) errors.password = validationError('passwordLettersDigits');
  if (form.confirmPassword !== form.password) errors.confirmPassword = validationError('passwordMismatch');
  if (!form.acceptTerms) errors.acceptTerms = validationError('acceptTerms');
  return errors;
}

/** Hồ sơ cá nhân: họ tên bắt buộc, SĐT không bắt buộc nhưng phải hợp lệ. */
export function validateProfile({ fullName, phone }) {
  const errors = {};
  if (!fullName?.trim()) errors.fullName = validationError('fullNameRequired');
  if (phone?.trim() && !isPhone(phone)) errors.phone = validationError('phoneInvalid');
  return errors;
}
