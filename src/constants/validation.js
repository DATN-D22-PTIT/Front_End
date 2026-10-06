/** Quy tắc kiểm tra dữ liệu form (khớp với validation phía backend). */
export const VN_PHONE_REGEX = /^(\+?84|0)(3|5|7|8|9)\d{8}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_MIN_LENGTH = 8;
/** Giờ dạng HH:mm (00:00–23:59), dùng cho khung giờ đi làm / tan làm. */
export const TIME_HHMM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
