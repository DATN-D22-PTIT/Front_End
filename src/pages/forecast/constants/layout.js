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

/** Chỉ số của biểu đồ diễn biến (màu giữ theo thiết kế). */
export const CHART_METRICS = [
  { id: 'humidity', labelKey: 'weather:metrics.humidity', icon: 'pi pi-cloud', color: '#0284c7' },
  { id: 'wind', labelKey: 'weather:metrics.wind', icon: 'pi pi-compass', color: '#0d9488' },
  { id: 'rain', labelKey: 'weather:metrics.rain', icon: 'pi pi-cloud', color: '#2563eb' },
  { id: 'temp', labelKey: 'weather:metrics.temperature', icon: 'pi pi-sun', color: '#d97706' },
];

/** Ngưỡng của thẻ đánh giá nhanh: mưa (mm) lớn nhất / gió (km/h) lớn nhất trong chu kỳ. */
export const CHART_ASSESSMENT = { RAIN_SHOWER_MM: 2, WIND_GUST_KMH: 20 };

/** Khả năng mưa (%) từ mức này trở lên thì in đậm trên thẻ giờ. */
export const RAIN_CHANCE_BOLD = 60;

/** Bảng đối chiếu hôm qua / hôm nay: 4 chỉ số (mã của service2 /forecast/compare-yesterday) và số chữ số thập phân. */
export const COMPARE_METRICS = ['TEMP_AVG', 'HUMIDITY_AVG', 'PRECIP_TOTAL', 'WIND_SPEED_AVG'];
export const COMPARE_DIGITS = { PRECIP_TOTAL: 1, WIND_SPEED_AVG: 1, HUMIDITY_AVG: 0, PRESSURE_AVG: 0 };

/** Lịch sử khu vực đã tìm: số thẻ tối đa. */
export const HISTORY_CARD_COUNT = 6;
