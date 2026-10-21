import { SIM_ERROR_CODES } from '@/constants/simulation';

/** Mã lỗi backend ({ code }) của lỗi axios; không có thì null. */
export const apiErrorCode = (error) => error?.response?.data?.code ?? null;

/** Lỗi khi chạy mô phỏng do chưa có model (409) / máy chủ AI không sẵn sàng (503): trang hiện banner thay vì toast. */
export function isRunUnavailableError(error) {
  const status = error?.response?.status;
  const code = apiErrorCode(error);
  return (status === 409 && code === SIM_ERROR_CODES.MODEL_UNAVAILABLE) || (status === 503 && code === SIM_ERROR_CODES.ENGINE_UNAVAILABLE);
}

/** 404: không có (vd. phiên chưa được đánh giá). */
export const isNotFound = (error) => error?.response?.status === 404;
