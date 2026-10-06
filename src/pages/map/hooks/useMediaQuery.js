import { useEffect, useState } from 'react';

const matches = (query) => typeof window !== 'undefined' && Boolean(window.matchMedia?.(query).matches);

/** true khi media query đang khớp (vd. MOBILE_MEDIA_QUERY), cập nhật khi đổi kích thước / xoay màn hình. */
export function useMediaQuery(query) {
  const [value, setValue] = useState(() => matches(query));
  useEffect(() => {
    const mql = window.matchMedia?.(query);
    if (!mql) return undefined;
    const onChange = () => setValue(mql.matches);
    onChange();
    mql.addEventListener?.('change', onChange);
    return () => mql.removeEventListener?.('change', onChange);
  }, [query]);
  return value;
}
