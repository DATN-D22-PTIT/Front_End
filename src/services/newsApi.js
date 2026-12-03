import { axiosClient } from '@/services/axiosClient';

/** Tin thời tiết từ báo điện tử (service1 qua api-gateway /api/v1/news/**, public). */
const BASE = '/news';

const unwrap = (res) => res.data?.data;

export const newsApi = {
  /**
   * Bài mới nhất trước.
   * @returns Promise<{ fetchedAt, sources: string[], items: [{ id, source, title, summary, link, imageUrl, publishedAt }] }>
   */
  weather({ limit, signal } = {}) {
    return axiosClient.get(`${BASE}/weather`, { params: { limit }, signal }).then(unwrap);
  },
};
