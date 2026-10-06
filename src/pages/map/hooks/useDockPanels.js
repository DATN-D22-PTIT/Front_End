import { useCallback, useState } from 'react';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { MAP_DOCK_DEFAULT_OPEN } from '../constants/mapConfig';

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.MAP_PANELS) || '{}');
    return { ...MAP_DOCK_DEFAULT_OPEN, ...(saved && typeof saved === 'object' ? saved : {}) };
  } catch {
    return MAP_DOCK_DEFAULT_OPEN;
  }
}

/** Bảng Cảnh báo / Địa điểm của tôi (màn rộng) đang mở hay thu gọn: { open: { key: bool }, toggle(key) }, nhớ theo trình duyệt. */
export function useDockPanels() {
  const [open, setOpen] = useState(load);
  const toggle = useCallback((key) => {
    setOpen((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(STORAGE_KEYS.MAP_PANELS, JSON.stringify(next));
      } catch {
        // Trình duyệt chặn localStorage: vẫn dùng được trong phiên hiện tại.
      }
      return next;
    });
  }, []);
  return { open, toggle };
}
