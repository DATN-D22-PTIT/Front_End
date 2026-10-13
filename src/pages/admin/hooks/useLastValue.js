import { useRef } from 'react';

/**
 * Giá trị khác null gần nhất: hộp thoại đang đóng (prop về null) vẫn giữ nội dung cũ trong lúc chạy hiệu ứng ẩn.
 */
export function useLastValue(value) {
  const ref = useRef(value);
  if (value != null) ref.current = value;
  return ref.current;
}
