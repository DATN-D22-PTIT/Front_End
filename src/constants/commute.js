/**
 * Khung giờ đi làm / tan làm (giờ địa phương, HH:mm) để báo khả năng mưa trên bản đồ (popup tỉnh, mục "48 giờ tới").
 * DEFAULT_COMMUTE_WINDOWS trùng mặc định của service1 (app.advisory); người dùng đăng nhập sửa ở Tài khoản → Tùy chọn
 * (lưu qua PUT /geo/favorites/commute), số khung trong khoảng COMMUTE_WINDOW_LIMITS.
 */
export const DEFAULT_COMMUTE_WINDOWS = [
  { start: '07:00', end: '09:00' },
  { start: '17:00', end: '19:00' },
];

export const COMMUTE_WINDOW_LIMITS = { MIN: 1, MAX: 3 };
