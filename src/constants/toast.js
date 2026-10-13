/**
 * Thời gian hiển thị toast (ms). DEFAULT: mặc định của ToastContext; UNDO: toast có nút "Hoàn tác" (cần đủ lâu để kịp bấm),
 * truyền qua tùy chọn từng lần gọi, vd. toast.info(nội dung, null, { life: TOAST_LIFE.UNDO }).
 */
export const TOAST_LIFE = {
  DEFAULT: 4000,
  UNDO: 8000,
};
