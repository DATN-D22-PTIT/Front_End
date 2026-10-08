import { useCallback, useState } from 'react';

function load(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved === 'true' ? true : saved === 'false' ? false : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Công tắc bật / tắt nhớ theo trình duyệt (localStorage, khóa trong STORAGE_KEYS), vd. cảnh báo thời tiết trên bản đồ.
 * Trình duyệt chặn localStorage thì vẫn dùng được trong phiên hiện tại.
 * @returns [on, toggle, set(value)]
 */
export function useStoredToggle(key, defaultValue) {
  const [on, setOn] = useState(() => load(key, defaultValue));
  const update = useCallback(
    (fn) =>
      setOn((prev) => {
        const next = Boolean(fn(prev));
        try {
          localStorage.setItem(key, String(next));
        } catch {
          // Không lưu được: giữ trạng thái trong phiên.
        }
        return next;
      }),
    [key],
  );
  const toggle = useCallback(() => update((prev) => !prev), [update]);
  const set = useCallback((value) => update(() => value), [update]);
  return [on, toggle, set];
}
