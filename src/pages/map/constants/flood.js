/**
 * Lũ sông (service1 /map/floods, GloFAS qua Open-Meteo Flood). Mức là mức TƯƠNG ĐỐI so với lưu lượng ngày của 3 năm gần
 * nhất (NORMAL dưới P90, HIGH từ P90, VERY_HIGH từ P98), không phải mức báo động chính thức BĐ1-BĐ3.
 * Tên: map:flood.levels.<LEVEL>; màu: lớp map-flood-l--<tone> (token --flood-*).
 */
export const FLOOD_LEVELS = ['NORMAL', 'HIGH', 'VERY_HIGH'];

export const FLOOD_LEVEL_TONE = { NORMAL: 'normal', HIGH: 'high', VERY_HIGH: 'very-high' };

/** Kích thước biểu tượng trạm (px): nhỏ khi xem toàn quốc, lớn từ LARGE_FROM_ZOOM. */
export const FLOOD_MARKER = { SMALL_PX: 16, LARGE_PX: 22, LARGE_FROM_ZOOM: 7 };
