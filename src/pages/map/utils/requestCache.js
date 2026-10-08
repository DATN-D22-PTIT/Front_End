/**
 * Bộ nhớ đệm kết quả request theo khóa (chỉ giữ dữ liệu đã tải xong, không giữ promise đang chờ để hủy được bằng
 * AbortSignal). Dùng cho giá trị lớp / lưới theo giờ dự báo: phát lại thanh thời gian không phải tải lại từng giờ.
 * Quá maxEntries thì bỏ mục cũ nhất.
 */
export function createRequestCache({ TTL_MS, MAX_ENTRIES }) {
  const entries = new Map(); // key -> { at, data }
  return {
    /** Có dữ liệu còn hạn thì trả ngay, không thì gọi load(signal) rồi lưu lại. */
    fetch(key, load, signal) {
      const hit = entries.get(key);
      if (hit && Date.now() - hit.at < TTL_MS) return Promise.resolve(hit.data);
      return load(signal).then((data) => {
        entries.delete(key);
        entries.set(key, { at: Date.now(), data });
        while (entries.size > MAX_ENTRIES) entries.delete(entries.keys().next().value);
        return data;
      });
    },
  };
}
