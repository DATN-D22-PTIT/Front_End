import { useEffect, useState } from 'react';

/**
 * Kích thước hiện tại (px, làm tròn) của một phần tử, cập nhật bằng ResizeObserver; chưa có phần tử -> { 0, 0 }.
 * @param element  phần tử DOM (lấy qua callback ref + useState để hook chạy lại khi phần tử đổi)
 */
export function useElementSize(element) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    if (!element || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([entry]) => {
      const box = entry.target.getBoundingClientRect();
      const width = Math.round(box.width);
      const height = Math.round(box.height);
      setSize((s) => (s.width === width && s.height === height ? s : { width, height }));
    });
    ro.observe(element);
    return () => ro.disconnect();
  }, [element]);
  return size;
}
