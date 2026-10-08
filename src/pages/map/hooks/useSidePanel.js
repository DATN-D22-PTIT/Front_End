import { useCallback, useState } from 'react';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { MAP_SIDE_PANEL_DEFAULT, MAP_SIDE_TABS } from '../constants/mapConfig';

const TABS = Object.values(MAP_SIDE_TABS);

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.MAP_PANELS) || '{}') || {};
    return {
      open: typeof saved.open === 'boolean' ? saved.open : MAP_SIDE_PANEL_DEFAULT.open,
      tab: TABS.includes(saved.tab) ? saved.tab : MAP_SIDE_PANEL_DEFAULT.tab,
      layersExpanded: typeof saved.layersExpanded === 'boolean' ? saved.layersExpanded : MAP_SIDE_PANEL_DEFAULT.layersExpanded,
    };
  } catch {
    return MAP_SIDE_PANEL_DEFAULT;
  }
}

function save(state) {
  try {
    localStorage.setItem(STORAGE_KEYS.MAP_PANELS, JSON.stringify(state));
  } catch {
    // Trình duyệt chặn localStorage: vẫn dùng được trong phiên hiện tại.
  }
}

/**
 * Trạng thái các bảng bên trái trang Bản đồ, nhớ theo trình duyệt: bảng "Cảnh báo | Địa điểm của tôi" (thẻ đang chọn, mở /
 * thu gọn - chọn thẻ khi đang thu gọn thì mở) và phần "Mở rộng" của bảng chọn lớp.
 * Trả về { open, tab, toggle(), setTab(key), layersExpanded, toggleLayers() }.
 */
export function useSidePanel() {
  const [state, setState] = useState(load);
  const update = useCallback((fn) => {
    setState((prev) => {
      const next = fn(prev);
      save(next);
      return next;
    });
  }, []);
  const toggle = useCallback(() => update((s) => ({ ...s, open: !s.open })), [update]);
  const setTab = useCallback((tab) => update((s) => ({ ...s, open: true, tab })), [update]);
  const toggleLayers = useCallback(() => update((s) => ({ ...s, layersExpanded: !s.layersExpanded })), [update]);
  return { open: state.open, tab: state.tab, toggle, setTab, layersExpanded: state.layersExpanded, toggleLayers };
}
