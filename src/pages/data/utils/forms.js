import { SOURCE_CODE_PATTERN, SOURCE_URL_PATTERN } from '@/constants/data';
import { rowsError } from './keyValue';

/** Lỗi riêng của form trang Dữ liệu (namespace data), cùng dạng { key, options } với validationError. */
const dataError = (key, options) => ({ key: `data:${key}`, options });

const blank = (v) => !String(v ?? '').trim();

/**
 * Đăng ký / sửa phiên bản model (POST, PUT /data/models): tên, phiên bản, mục đích, đường dẫn artifact bắt buộc; chỉ số
 * không thiếu khóa / trùng khóa. Trả về { field: { key, options } } (dịch lúc render).
 */
export function validateModel(form) {
  const errors = {};
  if (blank(form.name)) errors.name = dataError('forms.required');
  if (blank(form.version)) errors.version = dataError('forms.required');
  if (!form.purpose) errors.purpose = dataError('forms.required');
  if (blank(form.artifactPath)) errors.artifactPath = dataError('forms.required');
  const metrics = rowsError(form.metrics);
  if (metrics) errors.metrics = metrics;
  return errors;
}

/**
 * Thêm / sửa nguồn dữ liệu (POST, PUT /data/sources): mã (chỉ khi thêm) theo SOURCE_CODE_PATTERN, tên, loại, cách kết
 * nối bắt buộc; địa chỉ (không bắt buộc) là URL http(s) / ftp / ws(s); cấu hình không thiếu / trùng khóa.
 */
export function validateSource(form, isNew) {
  const errors = {};
  if (isNew) {
    if (blank(form.code)) errors.code = dataError('forms.required');
    else if (!SOURCE_CODE_PATTERN.test(form.code.trim())) errors.code = dataError('sources.form.codeInvalid');
  }
  if (blank(form.name)) errors.name = dataError('forms.required');
  if (!form.type) errors.type = dataError('forms.required');
  if (!form.connectionMethod) errors.connectionMethod = dataError('forms.required');
  if (!blank(form.endpointUrl) && !SOURCE_URL_PATTERN.test(form.endpointUrl.trim())) {
    errors.endpointUrl = dataError('sources.form.urlInvalid');
  }
  const config = rowsError(form.config);
  if (config) errors.config = config;
  return errors;
}

/** Chuỗi đã cắt khoảng trắng, rỗng -> null (trường không bắt buộc gửi lên API). */
export const optional = (v) => (blank(v) ? null : String(v).trim());
