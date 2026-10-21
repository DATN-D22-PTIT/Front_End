/**
 * Ô nhập cặp khóa / giá trị (chỉ số model, cấu hình nguồn) <-> object JSON gửi lên API.
 * Dòng: { id, key, value } với value là chuỗi người dùng nhập.
 */

let nextId = 0;

/** Một dòng mới (id dùng làm key của React). */
export const newRow = (key = '', value = '') => {
  nextId += 1;
  return { id: nextId, key, value };
};

/** Object (metrics / config) -> các dòng; giá trị không phải chuỗi hiện dạng JSON (số, mảng, object). */
export function toRows(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return [];
  return Object.entries(obj).map(([k, v]) => newRow(k, typeof v === 'string' ? v : JSON.stringify(v)));
}

// Số thập phân kiểu Việt Nam (0,92) cũng nhận là số.
const DECIMAL_COMMA = /^-?\d+,\d+$/;

/** Chuỗi nhập -> giá trị: số / true / false / null / mảng / object nếu là JSON hợp lệ, còn lại giữ là chuỗi. */
export function parseValue(text) {
  const s = String(text ?? '').trim();
  if (DECIMAL_COMMA.test(s)) return Number(s.replace(',', '.'));
  try {
    return JSON.parse(s);
  } catch {
    return s;
  }
}

const isBlank = (row) => !row.key.trim() && !String(row.value).trim();

/** Các dòng -> object (bỏ dòng trống); không còn dòng nào -> null. */
export function toObject(rows) {
  const filled = rows.filter((r) => !isBlank(r));
  if (!filled.length) return null;
  return Object.fromEntries(filled.map((r) => [r.key.trim(), parseValue(r.value)]));
}

/**
 * Lỗi của các dòng ({ key } khóa dịch namespace data, dịch lúc render) hoặc null: có giá trị mà thiếu khóa, khóa trùng.
 */
export function rowsError(rows) {
  const keys = [];
  for (const r of rows) {
    if (isBlank(r)) continue;
    const key = r.key.trim();
    if (!key) return { key: 'data:keyValue.keyRequired' };
    if (keys.includes(key)) return { key: 'data:keyValue.keyDuplicate', options: { key } };
    keys.push(key);
  }
  return null;
}

/** Giá trị chỉ số / cấu hình dạng chữ gọn để hiển thị: số theo locale, object / mảng dạng JSON. */
export const valueText = (v, formatNumber) =>
  v == null ? '-' : typeof v === 'number' ? formatNumber(v) : typeof v === 'object' ? JSON.stringify(v) : String(v);
