/**
 * Các pane Leaflet riêng của trang Bản đồ, xếp lớp theo zIndex (pane mặc định của Leaflet: overlay 400, marker 600).
 * name: tên pane (dùng cho <Pane name> và prop pane="..." của layer/marker).
 */
export const MAP_PANES = {
  PROVINCES: { name: 'wf-provinces', zIndex: 402 },
  COMMUNES: { name: 'wf-communes', zIndex: 404 },
  RADAR: { name: 'wf-radar', zIndex: 406 },
  MARKS: { name: 'wf-marks', zIndex: 408 },
  ARROWS: { name: 'wf-arrows', zIndex: 450 },
};
