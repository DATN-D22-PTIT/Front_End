import { useEffect, useRef } from 'react';

/**
 * Gọi `callback` mỗi `intervalMs` khi `active` (vd. còn yêu cầu xuất đang chạy); dừng khi active = false hoặc rời trang.
 */
export function usePolling(active, callback, intervalMs) {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  useEffect(() => {
    if (!active) return undefined;
    const id = setInterval(() => callbackRef.current(), intervalMs);
    return () => clearInterval(id);
  }, [active, intervalMs]);
}
