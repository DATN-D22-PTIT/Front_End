/**
 * Sóng biển (service1 /map/marine, Open-Meteo Marine). Thang màu độ cao sóng (m) cho điểm biển và chú giải, mốc theo
 * thang trạng thái biển WMO / Douglas của backend: < 0,5 m lặng - sóng rất nhỏ (xanh dương), 1,25 m sóng nhỏ -> vừa (xanh
 * lá), 2,5 m biển động - cảnh báo (vàng), 4 m biển động mạnh - nguy hiểm (cam), 6 m (đỏ), từ 9 m (tím). Cùng dạng
 * { stops, ticks } với lớp bản đồ để dùng chung colorFor / legendGradient / tickPosition của constants/mapLayers.
 */
export const WAVE_SCALE = {
  key: 'wave',
  unit: 'm',
  stops: [
    [0, '#bae6fd'],
    [0.5, '#38bdf8'],
    [1.25, '#22c55e'],
    [2.5, '#eab308'],
    [4, '#f97316'],
    [6, '#dc2626'],
    [9, '#7e22ce'],
  ],
  ticks: [0, 1.25, 2.5, 4, 6, 9],
};

/**
 * Trạng thái biển (mã cố định của service1, tên map:marine.seaStates.<STATE>) -> hậu tố lớp màu map-sea-tone--<tone>
 * (token --sea-* của styles/theme.css, dùng chung với thẻ Biển của trang Dự báo).
 */
export const SEA_STATE_TONE = {
  CALM: 'calm',
  SMOOTH: 'calm',
  SLIGHT: 'slight',
  MODERATE: 'moderate',
  ROUGH: 'rough',
  VERY_ROUGH: 'very-rough',
  HIGH: 'high',
  VERY_HIGH: 'high',
  PHENOMENAL: 'high',
};

/** Cảnh báo biển: WARNING sóng >= 2,5 m (biển động), DANGER >= 4 m -> tone của Pill (nhãn map:marine.warnings.<W>). */
export const MARINE_WARNING_TONE = { WARNING: 'warning', DANGER: 'danger' };

/** Kích thước điểm biển (px): nhỏ khi xem toàn quốc, lớn (có mũi tên hướng sóng rõ hơn) từ LARGE_FROM_ZOOM. */
export const MARINE_MARKER = { SMALL_PX: 18, LARGE_PX: 26, LARGE_FROM_ZOOM: 6.5 };
