import { axiosClient } from '@/services/axiosClient';

/**
 * API Module 2 của service2 (qua api-gateway):
 *  - /locations/**  : xác định vị trí (UC2.1), tìm kiếm & lịch sử (UC2.2)
 *  - /forecast/**   : dự báo giờ (UC2.3), dự báo ngày (UC2.4), đối chiếu hôm qua (UC2.5)
 */
const unwrap = (res) => res.data?.data;

export const forecastApi = {
  /** Tọa độ -> phường/xã gần nhất (public). */
  resolveLocation(lat, lon, { signal } = {}) {
    return axiosClient.get('/locations/resolve', { params: { lat, lon }, signal }).then(unwrap);
  },

  /** Chi tiết một địa điểm (public). */
  getLocation(id, { signal } = {}) {
    return axiosClient.get(`/locations/${id}`, { signal }).then(unwrap);
  },

  /** Autocomplete địa điểm hành chính (public). */
  searchLocations(q, { limit = 8, signal } = {}) {
    return axiosClient.get('/locations/search', { params: { q, limit }, signal }).then(unwrap);
  },

  /** Vị trí mặc định của user đã đăng nhập; null nếu chưa có (204). */
  async getCurrentLocation({ signal } = {}) {
    const res = await axiosClient.get('/locations/current', {
      signal,
      validateStatus: (status) => status === 200 || status === 204,
    });
    return res.status === 204 ? null : res.data?.data;
  },

  /** Địa điểm xem gần đây (yêu cầu đăng nhập). */
  getRecent({ signal } = {}) {
    return axiosClient.get('/locations/recent', { signal }).then(unwrap);
  },

  /** Ghi nhận lượt chọn địa điểm (yêu cầu đăng nhập); query = từ khóa người dùng đã gõ (nếu chọn từ kết quả tìm kiếm). */
  addRecent(locationId, query) {
    return axiosClient.post('/locations/recent', query ? { locationId, query } : { locationId }).then(unwrap);
  },

  deleteRecent(locationId) {
    return axiosClient.delete(`/locations/recent/${locationId}`).then(unwrap);
  },

  /** Dự báo theo giờ. date: 'yyyy-MM-dd' (bỏ trống = hôm nay), hours: 1..72. */
  getHourly(locationId, { date, hours } = {}, { signal } = {}) {
    return axiosClient
      .get('/forecast/hourly', { params: { locationId, date, hours }, signal, timeout: 25000 })
      .then(unwrap);
  },

  /** Dự báo 7 hoặc 10 ngày. */
  getDaily(locationId, days = 7, { signal } = {}) {
    return axiosClient
      .get('/forecast/daily', { params: { locationId, days }, signal, timeout: 25000 })
      .then(unwrap);
  },

  /** Đối chiếu hôm qua và hôm nay. */
  getCompare(locationId, { signal } = {}) {
    return axiosClient
      .get('/forecast/compare-yesterday', { params: { locationId }, signal, timeout: 25000 })
      .then(unwrap);
  },
};
