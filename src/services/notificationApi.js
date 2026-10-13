import { axiosClient } from '@/services/axiosClient';

/**
 * Thông báo của người dùng đăng nhập (service1 qua api-gateway /api/v1/notifications/**, bắt buộc token).
 * title / content do backend dịch theo Accept-Language (axiosClient tự gửi), danh sách mới nhất trước.
 * Gửi thông báo hệ thống (broadcast, chỉ ADMIN) nằm ở adminApi.
 */
const BASE = '/notifications';

const unwrap = (res) => res.data?.data;

export const notificationApi = {
  /**
   * @param status 'all' | 'unread' (NOTIFICATION_STATUS); type: một mã loại hoặc bỏ trống = mọi loại
   * @returns Promise<{ items: [{ id, type, severity, title, content, regionCode, regionName, link, createdAt, isRead }],
   *   unreadCount, page, size, total }>
   */
  list({ status, type, page = 0, size, signal } = {}) {
    const params = { status, page, size };
    if (type) params.type = type;
    return axiosClient.get(BASE, { params, signal }).then(unwrap);
  },

  /** @returns Promise<{ unreadCount }> */
  unreadCount({ signal } = {}) {
    return axiosClient.get(`${BASE}/unread-count`, { signal }).then(unwrap);
  },

  /** Đánh dấu đã đọc; trả về thông báo sau khi cập nhật. */
  markRead(id) {
    return axiosClient.post(`${BASE}/${encodeURIComponent(id)}/read`).then(unwrap);
  },

  /** @returns Promise<{ updated }> */
  markAllRead() {
    return axiosClient.post(`${BASE}/read-all`).then(unwrap);
  },

  /** Ẩn thông báo khỏi danh sách của người dùng (204 hoặc ok). */
  remove(id) {
    return axiosClient.delete(`${BASE}/${encodeURIComponent(id)}`);
  },

  /**
   * @returns Promise<{ enabled, types: { SEVERE_WEATHER, TEMPERATURE_ALERT, RAIN_ALERT, DAILY_SUMMARY, SYSTEM },
   *   scope: 'FAVORITES' | 'DEFAULT', minLevel: 'INFO' | 'WARNING' | 'DANGER', quietHours: { enabled, start, end } }>
   */
  getSettings({ signal } = {}) {
    return axiosClient.get(`${BASE}/settings`, { signal }).then(unwrap);
  },

  /** Ghi đè cài đặt (cùng dạng getSettings); trả về cài đặt đã lưu. */
  saveSettings(settings) {
    return axiosClient.put(`${BASE}/settings`, settings).then(unwrap);
  },
};
