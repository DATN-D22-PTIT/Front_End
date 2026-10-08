/** Thẻ Biển của trang Dự báo (GET /map/marine/nearest?province= của service1, Open-Meteo Marine). */

/** Số giờ hiển thị trên biểu đồ sóng / mực nước. */
export const MARINE_CHART_HOURS = 48;

/** Chiều cao biểu đồ (px): sóng (chính) và mực nước (phụ). */
export const MARINE_CHART_HEIGHT = { main: 190, secondary: 120 };

/** Màu chuỗi số liệu (token trong styles/theme.css): sóng tổng, sóng gió, sóng lừng theo bảng phân loại; mực nước một màu. */
export const MARINE_COLORS = {
  wave: 'var(--viz-1, #2a78d6)',
  windWave: 'var(--viz-2, #eb6834)',
  swell: 'var(--viz-3, #1baf7a)',
  seaLevel: 'var(--chart-humidity, #0369a1)',
};

/** id của thẻ Biển (băng cảnh báo bão / sóng có thể cuộn tới). */
export const MARINE_ANCHOR = 'marine';
