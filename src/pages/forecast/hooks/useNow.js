import { useEffect, useState } from 'react';
import { NOW_TICK_MS } from '../constants/sunMoon';

/** Thời điểm hiện tại, tự cập nhật mỗi NOW_TICK_MS (vị trí mặt trời trên cung, đếm ngày tới trăng tròn). */
export function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), NOW_TICK_MS);
    return () => clearInterval(id);
  }, []);
  return now;
}
