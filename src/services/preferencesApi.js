import { axiosClient } from '@/services/axiosClient';

/**
 * Tùy chọn cá nhân lưu theo tài khoản (UC6.4, service1 qua api-gateway `/api/v1/preferences`, bắt buộc đăng nhập).
 * Chỉ gồm vị trí mặc định, đơn vị, ngôn ngữ, giao diện; địa điểm yêu thích, giờ đi làm, cài đặt thông báo có API riêng.
 * Trường null = chưa từng lưu trên server (tài khoản mới).
 */
const BASE = '/preferences';

const unwrap = (res) => res.data?.data;

export const preferencesApi = {
  /**
   * @returns Promise<{ defaultRegion: { code, name, lat, lon } | null, tempUnit: 'C' | 'F' | null,
   *   windUnit: 'kmh' | 'ms' | null, language: 'vi' | 'en' | null, themeMode: 'auto' | 'light' | 'dark' | null, updatedAt }>
   */
  get({ signal } = {}) {
    return axiosClient.get(BASE, { signal }).then(unwrap);
  },

  /**
   * Cập nhật một phần: trường vắng mặt / null giữ nguyên trên server.
   * @param patch { defaultRegionCode?: mã tỉnh, tempUnit?, windUnit?, language?, themeMode? }
   * @returns Promise<cùng dạng với get()> (giá trị sau khi lưu)
   */
  update(patch) {
    return axiosClient.put(BASE, patch).then(unwrap);
  },
};
