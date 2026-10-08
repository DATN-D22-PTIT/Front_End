/**
 * Công tắc ở phần Mở rộng của Lớp dữ liệu: "Lớp phủ" (radar mưa, bão / ATNĐ, sóng biển, lũ sông) và "Hiển thị" (cảnh báo thời tiết -
 * công tắc tổng của huy hiệu trên bản đồ và thẻ Cảnh báo; tô mượt - bản đồ nhiệt UC1.5).
 * Cảnh báo thời tiết nhớ theo trình duyệt (STORAGE_KEYS.MAP_ALERTS), các công tắc khác không lưu lại.
 */
export const MAP_OVERLAYS = {
  ALERTS: 'alerts',
  HEATMAP: 'heatmap',
  RADAR: 'radar',
  STORMS: 'storms',
  MARINE: 'marine',
  FLOODS: 'floods',
};

/**
 * Thứ tự công tắc, icon và khóa i18n (namespace map): labelKey tên, hintKey gợi ý (title), idleKey gợi ý khi đang bật
 * nhưng tạm ẩn (bản đồ nhiệt ở mức xã). display: thuộc nhóm "Hiển thị".
 */
export const OVERLAY_ITEMS = [
  { key: MAP_OVERLAYS.RADAR, icon: 'pi pi-wave-pulse', labelKey: 'layerPicker.radar', hintKey: 'layerPicker.radarHint' },
  { key: MAP_OVERLAYS.STORMS, icon: 'pi pi-sync', labelKey: 'overlays.storms.label', hintKey: 'overlays.storms.hint' },
  { key: MAP_OVERLAYS.MARINE, icon: 'pi pi-compass', labelKey: 'overlays.marine.label', hintKey: 'overlays.marine.hint' },
  { key: MAP_OVERLAYS.FLOODS, icon: 'pi pi-chart-line', labelKey: 'overlays.floods.label', hintKey: 'overlays.floods.hint' },
  {
    key: MAP_OVERLAYS.ALERTS,
    icon: 'pi pi-exclamation-triangle',
    labelKey: 'layerPicker.alerts',
    hintKey: 'layerPicker.alertsHint',
    display: true,
  },
  {
    key: MAP_OVERLAYS.HEATMAP,
    icon: 'pi pi-palette',
    labelKey: 'layerPicker.heatmap',
    hintKey: 'layerPicker.heatmapHint',
    idleKey: 'layerPicker.heatmapIdle',
    display: true,
  },
];

/**
 * Mặc định khi mở trang: tô mượt và bão / ATNĐ bật (bão là thông tin an toàn, không có bão hoạt động thì không vẽ gì; tắt
 * cảnh báo vẫn vẽ cơn bão vì đó là một lớp, chỉ bỏ dòng bão trong danh sách cảnh báo).
 * Cảnh báo thời tiết: mặc định bật (ALERTS_DEFAULT), lần sau theo lựa chọn đã lưu.
 */
export const ALERTS_DEFAULT = true;

export const OVERLAY_DEFAULTS = {
  [MAP_OVERLAYS.HEATMAP]: true,
  [MAP_OVERLAYS.RADAR]: false,
  [MAP_OVERLAYS.STORMS]: true,
  [MAP_OVERLAYS.MARINE]: false,
  [MAP_OVERLAYS.FLOODS]: false,
};
