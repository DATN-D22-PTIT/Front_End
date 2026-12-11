/**
 * Hằng số giao diện trang Dự báo (bố cục: dải thẻ giờ, bảng 7 ngày, bảng đối chiếu, biểu đồ diễn biến, lịch sử khu vực).
 */

/** Thẻ của trang. */
export const FORECAST_TABS = ['hourly', 'daily', 'compare'];

/** Số thẻ giờ trên dải theo giờ và số ngày của bảng / biểu đồ theo ngày. */
export const HOURLY_CARD_COUNT = 11;
export const WEEKLY_DAY_COUNT = 7;

/** Biểu đồ diễn biến: số điểm theo giờ (24 giờ) và theo ngày; nhiều hơn LABEL_EVERY_LIMIT điểm thì chỉ ghi nhãn cách một. */
export const CHART_HOURLY_POINTS = 24;
export const CHART_DAILY_POINTS = 7;
export const CHART_LABEL_EVERY_LIMIT = 12;

/**
 * Chỉ số của biểu đồ diễn biến (4 chỉ số đầu giữ màu theo thiết kế). zeroBase: trục bắt đầu từ 0; không có thì trục
 * co theo số liệu (nhiệt độ, áp suất ~1.010 hPa, điểm sương).
 * dayView: biểu đồ tương ứng trong chi tiết một ngày (DAY_CHART_VIEWS hoặc 'temp').
 */
export const CHART_METRICS = [
  { id: 'humidity', labelKey: 'weather:metrics.humidity', dayView: 'humidity', icon: 'pi pi-cloud', color: '#0284c7', zeroBase: true },
  { id: 'wind', labelKey: 'weather:metrics.wind', dayView: 'wind', icon: 'pi pi-compass', color: '#0d9488', zeroBase: true, altKey: 'weather:metrics.windGusts' },
  { id: 'rain', labelKey: 'weather:metrics.rain', dayView: 'rainAmount', icon: 'pi pi-cloud', color: '#2563eb', zeroBase: true },
  { id: 'temp', labelKey: 'weather:metrics.temperature', dayView: 'temp', icon: 'pi pi-sun', color: '#d97706', altKey: 'weather:metrics.feelsLike' },
  { id: 'pressure', labelKey: 'weather:metrics.pressure', dayView: 'pressure', icon: 'pi pi-gauge', color: '#7c3aed' },
  { id: 'dewPoint', labelKey: 'weather:metrics.dewPoint', dayView: 'dewPoint', icon: 'pi pi-sliders-h', color: '#0891b2' },
  { id: 'visibility', labelKey: 'weather:metrics.visibility', dayView: 'visibility', icon: 'pi pi-eye', color: '#b45309', zeroBase: true },
  { id: 'uv', labelKey: 'weather:metrics.uv', dayView: 'uv', icon: 'pi pi-shield', color: '#c026d3', zeroBase: true },
  { id: 'cloud', labelKey: 'weather:metrics.cloud', dayView: 'cloud', icon: 'pi pi-cloud', color: '#64748b', zeroBase: true },
];

/**
 * altKey: chỉ số có đường thứ hai nét đứt (gió giật, nhiệt độ cảm nhận) - màu CHART_ALT_COLOR.
 * CHART_ARROW_Y: vị trí hàng mũi tên hướng gió (tọa độ y trong viewBox).
 */
export const CHART_ALT_COLOR = '#e11d48';
export const CHART_ARROW_Y = 24;

/** Chiều cao (px) hai biểu đồ theo giờ trong chi tiết một ngày. */
export const DAY_CHART_HEIGHT = 170;

/**
 * Biểu đồ mở khi bấm một chỉ số trong chi tiết ngày: metric = chỉ số của buildHourlyCharts, chart = key biểu đồ lấy ra.
 * 'temp' và 'uvClear' vẽ riêng ở utils/dayChart.js.
 */
export const DAY_CHART_VIEWS = {
  humidity: { metric: 'humidity', chart: 'humidity' },
  rainChance: { metric: 'rain', chart: 'rainChance' },
  rainAmount: { metric: 'rain', chart: 'rainAmount' },
  wind: { metric: 'wind', chart: 'wind' },
  uv: { metric: 'uv', chart: 'uv' },
  sunshine: { metric: 'solar', chart: 'sunshine' },
  radiation: { metric: 'solar', chart: 'radiation' },
  dewPoint: { metric: 'dewPoint', chart: 'dewPoint' },
  cloud: { metric: 'cloud', chart: 'cloud' },
  visibility: { metric: 'visibility', chart: 'visibility' },
  pressure: { metric: 'pressure', chart: 'pressure' },
  cape: { metric: 'thunder', chart: 'cape' },
  et0: { metric: 'agri', chart: 'et0' },
};

/** Khả năng mưa (%) từ mức này trở lên thì in đậm trên thẻ giờ. */
export const RAIN_CHANCE_BOLD = 60;

/** Bảng đối chiếu hôm qua / hôm nay: 4 chỉ số (mã của service2 /forecast/compare-yesterday) và số chữ số thập phân. */
export const COMPARE_METRICS = ['TEMP_AVG', 'HUMIDITY_AVG', 'PRECIP_TOTAL', 'WIND_SPEED_AVG'];
export const COMPARE_DIGITS = { PRECIP_TOTAL: 1, WIND_SPEED_AVG: 1, HUMIDITY_AVG: 0, PRESSURE_AVG: 0 };

/** Lịch sử khu vực đã tìm: số thẻ tối đa. */
export const HISTORY_CARD_COUNT = 6;

/** Tự tải lại khi nguồn dự báo tạm lỗi hoặc chưa có số liệu: khoảng cách giữa các lần (ms) và số lần tối đa. */
export const FORECAST_RETRY = { DELAY_MS: 30_000, MAX: 5 };
