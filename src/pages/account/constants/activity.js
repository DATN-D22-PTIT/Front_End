/**
 * Hằng số thẻ Lịch sử hoạt động của trang Tài khoản (UC6.6, GET /auth/me/audit-logs).
 * Mã hành động / kết quả và nhãn dùng chung với nhật ký của trang Quản trị (pages/admin/constants/admin.js).
 */

/** Phân trang bảng (server tối đa 100 dòng / trang). */
export const ACTIVITY_PAGE = {
  SIZE: 10,
  SIZES: [10, 20, 50],
};

/**
 * Nhận dạng gọn trình duyệt / hệ điều hành từ User-Agent để hiện cột Thiết bị (tên thương hiệu, không dịch).
 * Thứ tự quan trọng: mẫu cụ thể đứng trước (Edge, Opera, Cốc Cốc đều chứa "Chrome"; Chrome chứa "Safari"; iOS chứa
 * "Mac OS X"; Android chứa "Linux").
 */
export const USER_AGENT_BROWSERS = [
  { name: 'Edge', pattern: /Edg(e|A|iOS)?\// },
  { name: 'Opera', pattern: /OPR\/|Opera/ },
  { name: 'Cốc Cốc', pattern: /coc_coc_browser/i },
  { name: 'Samsung Internet', pattern: /SamsungBrowser\// },
  { name: 'Firefox', pattern: /Firefox\/|FxiOS\// },
  { name: 'Chrome', pattern: /Chrome\/|CriOS\// },
  { name: 'Safari', pattern: /Safari\// },
];

export const USER_AGENT_SYSTEMS = [
  { name: 'Windows', pattern: /Windows/ },
  { name: 'Android', pattern: /Android/ },
  { name: 'iOS', pattern: /iPhone|iPad|iPod/ },
  { name: 'macOS', pattern: /Mac OS X|Macintosh/ },
  { name: 'Linux', pattern: /Linux|X11/ },
];
