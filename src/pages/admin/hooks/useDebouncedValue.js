import { useEffect, useState } from 'react';

/** Giá trị đi sau `value` một khoảng `delayMs` (ô tìm kiếm: chỉ gọi API khi người dùng ngừng gõ). */
export function useDebouncedValue(value, delayMs) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(id);
  }, [value, delayMs]);
  return debounced;
}
