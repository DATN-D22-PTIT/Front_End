/**
 * Các pane Leaflet riêng của trang Bản đồ, xếp lớp theo zIndex (pane mặc định của Leaflet: tile 200 - bản đồ nền,
 * overlay 400, marker 600). name: tên pane (dùng cho <Pane name> và prop pane="..." của layer/marker).
 * HEATMAP nằm trên bản đồ nền và dưới ranh giới tỉnh, để viền tỉnh luôn thấy được trên bản đồ nhiệt.
 */
export const MAP_PANES = {
  HEATMAP: { name: 'wf-heatmap', zIndex: 401 },
  PROVINCES: { name: 'wf-provinces', zIndex: 402 },
  COMMUNES: { name: 'wf-communes', zIndex: 404 },
  RADAR: { name: 'wf-radar', zIndex: 406 },
  MARKS: { name: 'wf-marks', zIndex: 408 },
  ARROWS: { name: 'wf-arrows', zIndex: 450 },
  // Nhãn của bản đồ nền (tên địa danh, đường, biển): trên lớp tô màu (bản đồ nhiệt, tỉnh, xã, radar) để chữ không bị
  // phủ mờ, dưới vị trí của tôi / mũi tên gió / marker / nhãn chủ quyền / popup. BasemapLayer tự tạo pane này.
  LABELS: { name: 'wf-labels', zIndex: 407 },
  // Huy hiệu cảnh báo tại tâm tỉnh (mức WARNING / DANGER): trên mũi tên gió để bấm được, dưới pane marker mặc định (600)
  // chứa nhãn chủ quyền Hoàng Sa / Trường Sa / Biển Đông, nên nhãn chủ quyền luôn nằm trên nếu có chồng lấn.
  ADVISORIES: { name: 'wf-advisories', zIndex: 452 },
  // Vùng ảnh hưởng (nón) của bão: lớp tô nhạt như lớp tỉnh / xã, nằm dưới radar và nhãn bản đồ nền (chữ không bị phủ).
  STORM_CONE: { name: 'wf-storm-cone', zIndex: 405 },
  // Đường đi, điểm theo cấp và vị trí hiện tại của bão; điểm biển; trạm lũ sông: các lớp điểm bấm được, trên nhãn bản đồ
  // nền (407) và vị trí của tôi (408), dưới mũi tên gió / huy hiệu cảnh báo / nhãn chủ quyền / popup.
  STORM_TRACK: { name: 'wf-storm-track', zIndex: 409 },
  MARINE: { name: 'wf-marine', zIndex: 410 },
  FLOODS: { name: 'wf-floods', zIndex: 411 },
};
