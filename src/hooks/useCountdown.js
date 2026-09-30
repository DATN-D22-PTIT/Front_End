import { useCallback, useEffect, useState } from 'react';

/** Đếm ngược theo giây, dùng cho nút "Gửi lại mã OTP". */
export function useCountdown() {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (seconds <= 0) return undefined;
    const id = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [seconds]);

  const start = useCallback((value) => setSeconds(value), []);

  return { seconds, running: seconds > 0, start };
}
