/**
 * Các chỉ số chọn được trên biểu đồ "Theo giờ" (nút chọn phía trên biểu đồ).
 * Nhãn: forecast:hourly.metrics.<key>; cách vẽ từng chỉ số nằm ở utils/hourlyChart.js.
 */
export const HOURLY_METRICS = [
  { key: 'temp', icon: 'pi pi-chart-line' },
  { key: 'rain', icon: 'pi pi-cloud-download' },
  { key: 'dewPoint', icon: 'pi pi-sliders-h' },
  { key: 'wind', icon: 'pi pi-compass' },
  { key: 'cloud', icon: 'pi pi-cloud' },
  { key: 'humidity', icon: 'pi pi-percentage' },
  { key: 'pressure', icon: 'pi pi-gauge' },
  { key: 'visibility', icon: 'pi pi-eye' },
  { key: 'thunder', icon: 'pi pi-bolt' },
  { key: 'solar', icon: 'pi pi-sun' },
  { key: 'uv', icon: 'pi pi-shield' },
  { key: 'agri', icon: 'pi pi-sitemap' },
  { key: 'aqi', icon: 'pi pi-heart' },
];

/** id khối biểu đồ theo giờ (cuộn tới khi bấm ô chỉ số ở thẻ hiện tại). */
export const HOURLY_CHART_ANCHOR = 'hourly-chart';

/** Mặc định: nhiệt độ + khả năng mưa (giống biểu đồ trước đây). */
export const DEFAULT_HOURLY_METRIC = 'temp';

/**
 * Chiều cao biểu đồ (px): biểu đồ chính và các biểu đồ phụ xếp bên dưới (cùng trục thời gian; mỗi biểu đồ một đơn vị
 * để không phải dùng hai trục Y).
 */
export const HOURLY_CHART_HEIGHT = { main: 220, secondary: 130 };
