/** Lấy thông báo lỗi dễ đọc từ lỗi axios. */
export function getErrorMessage(error, fallback = 'Đã có lỗi xảy ra, vui lòng thử lại') {
  if (!error?.response) {
    return 'Không kết nối được máy chủ. Hãy kiểm tra api-gateway và authen-service đã chạy chưa.';
  }
  return error.response.data?.message || fallback;
}

/** Lỗi validate theo từng field do backend trả về: { email: '...', password: '...' } */
export function getFieldErrors(error) {
  return error?.response?.data?.errors || {};
}
