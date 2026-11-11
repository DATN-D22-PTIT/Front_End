/**
 * Hằng số trang Dữ liệu & AI (Module 5). Nhãn lưu dưới dạng khóa dịch (namespace data / weather), dịch lúc render.
 * Mã (trạng thái, loại dữ liệu, mục đích model...) khớp enum của simulation-service và schema weather_db
 * (database/mongodb/02_init_weather_db.js).
 */

/** Thẻ của trang (?tab=<key>), nhãn = t(`data:tabs.${key}`); thẻ đầu tiên là mặc định. */
export const DATA_TABS = ['ingestion', 'observations', 'exports', 'models', 'sources'];

/** Vai trò được thêm / sửa / xóa (Nhà nghiên cứu chỉ xem). */
export const DATA_WRITE_ROLES = ['ADMIN'];

/** Giá trị "Tất cả" của các ô lọc (Dropdown coi chuỗi rỗng là chưa chọn nên không dùng ''); không gửi lên API. */
export const FILTER_ALL = '__all';

/** Phân trang bảng: mặc định = size mặc định của API (20), API nhận tối đa MAX. */
export const DATA_PAGE = {
  SIZE: 20,
  SIZES: [10, 20, 50, 100],
  MAX: 100,
};

/** Trạng thái bản ghi thu thập (raw_weather_ingestions.status). */
export const INGESTION_STATUS = {
  PENDING: { labelKey: 'data:ingestionStatus.PENDING', tone: 'neutral' },
  PROCESSING: { labelKey: 'data:ingestionStatus.PROCESSING', tone: 'warning' },
  PROCESSED: { labelKey: 'data:ingestionStatus.PROCESSED', tone: 'success' },
  FAILED: { labelKey: 'data:ingestionStatus.FAILED', tone: 'danger' },
};

/**
 * Thẻ tổng hợp dữ liệu đầu vào (GET /data/ingestions/summary): statuses = các trạng thái cộng dồn vào thẻ
 * (null = tổng số), nhãn = t(`data:ingestion.summary.${key}`).
 */
export const INGESTION_SUMMARY_CARDS = [
  { key: 'total', icon: 'pi pi-database', tone: 'brand', statuses: null },
  { key: 'processed', icon: 'pi pi-check-circle', tone: 'success', statuses: ['PROCESSED'] },
  { key: 'failed', icon: 'pi pi-times-circle', tone: 'danger', statuses: ['FAILED'] },
  { key: 'pending', icon: 'pi pi-clock', tone: 'warning', statuses: ['PENDING', 'PROCESSING'] },
];

/** Trạng thái nguồn dữ liệu (weather_data_sources.status). */
export const SOURCE_STATUS = {
  ACTIVE: { labelKey: 'data:sourceStatus.ACTIVE', tone: 'success' },
  INACTIVE: { labelKey: 'data:sourceStatus.INACTIVE', tone: 'neutral' },
  ERROR: { labelKey: 'data:sourceStatus.ERROR', tone: 'danger' },
};

/** Loại nguồn; nhãn = t(`data:sourceTypes.${code}`). */
export const SOURCE_TYPES = ['EXTERNAL_API', 'SENSOR', 'SATELLITE', 'RADAR', 'MANUAL'];

/** Cách kết nối; nhãn = t(`data:connectionMethods.${code}`). */
export const CONNECTION_METHODS = ['REST', 'FTP', 'FILE_UPLOAD', 'STREAM', 'MANUAL'];

/** Mã nguồn (= _id của weather_data_sources): chữ in hoa, số, gạch dưới (khớp backend). */
export const SOURCE_CODE_PATTERN = /^[A-Z0-9_]+$/;

/** Địa chỉ kết nối hợp lệ của nguồn (khi có nhập). */
export const SOURCE_URL_PATTERN = /^(https?|ftp|wss?):\/\/\S+$/i;

/** Giới hạn độ dài ô nhập của biểu mẫu nguồn / model. */
export const DATA_FORM_LIMITS = {
  CODE_MAX: 50,
  NAME_MAX: 120,
  VERSION_MAX: 50,
  TEXT_MAX: 500,
  CHANGELOG_MAX: 2000,
};

/** Trạng thái phiên bản model AI (ai_model_versions.status). */
export const MODEL_STATUS = {
  DRAFT: { labelKey: 'data:modelStatus.DRAFT', tone: 'neutral' },
  TRAINING: { labelKey: 'data:modelStatus.TRAINING', tone: 'warning' },
  TESTING: { labelKey: 'data:modelStatus.TESTING', tone: 'info' },
  DEPLOYED: { labelKey: 'data:modelStatus.DEPLOYED', tone: 'success' },
  RETIRED: { labelKey: 'data:modelStatus.RETIRED', tone: 'neutral' },
};

/** Trạng thái quản trị viên được chuyển tới (PUT /data/models/{id}/status), kèm biểu tượng menu. */
export const MODEL_STATUS_TARGETS = [
  { status: 'TESTING', icon: 'pi pi-check-square' },
  { status: 'DEPLOYED', icon: 'pi pi-play' },
  { status: 'RETIRED', icon: 'pi pi-power-off' },
];

/** Trạng thái được xóa model (backend còn kiểm tra model không được phiên mô phỏng nào dùng). */
export const MODEL_DELETABLE_STATUSES = ['DRAFT', 'RETIRED'];

/** Mục đích model (hệ thống chỉ dùng model AI để mô phỏng); nhãn = t(`data:modelPurposes.${code}`). */
export const MODEL_PURPOSES = ['SIMULATION'];

/** Số chỉ số model hiện gọn trong bảng (đầy đủ ở hộp thoại chi tiết). */
export const MODEL_METRICS_PREVIEW = 2;

/** Số chữ số thập phân tối đa khi hiện chỉ số model (MAE, RMSE...). */
export const MODEL_METRIC_DIGITS = 4;

/** Độ phân giải dữ liệu thực đo (observed_weather_history.meta.granularity); nhãn = t(`data:granularity.${code}`). */
export const OBSERVATION_GRANULARITY = ['HOURLY', 'DAILY'];

/** Tra cứu dữ liệu thực đo: khoảng mặc định, khoảng tối đa mỗi lần (khớp giới hạn khoảng ngày của simulation-service). */
export const OBSERVATION_RANGE = {
  DEFAULT_DAYS: 7,
  MAX_DAYS: 31,
};

/** Số điểm tối đa của biểu đồ dữ liệu thực đo (31 ngày theo giờ = 744 điểm). */
export const OBSERVATION_CHART_MAX_POINTS = 800;

/** m/s -> km/h (windSpeed của API tính bằng m/s, giao diện đổi theo đơn vị người dùng chọn). */
export const MS_TO_KMH = 3.6;

/**
 * Chỉ số thời tiết dùng chung cho tra cứu / xuất dữ liệu (cùng tên với WeatherMetrics của service2).
 * kind: 'temp' | 'wind' đổi theo đơn vị người dùng chọn; unit: ký hiệu cố định; digits: số chữ số thập phân;
 * color: màu đường biểu đồ (token theme, đổi theo sáng / tối); bars: vẽ dạng cột (lượng mưa).
 */
export const WEATHER_METRICS = [
  { key: 'temp', labelKey: 'weather:metrics.temperature', kind: 'temp', digits: 1, color: 'var(--viz-2)' },
  { key: 'humidity', labelKey: 'weather:metrics.humidity', unit: '%', digits: 0, color: 'var(--chart-humidity)' },
  { key: 'precipitation', labelKey: 'weather:metrics.precipitation', unit: ' mm', digits: 1, color: 'var(--chart-rain)', bars: true },
  { key: 'windSpeed', labelKey: 'weather:metrics.windSpeed', kind: 'wind', color: 'var(--chart-wind)' },
  { key: 'pressure', labelKey: 'weather:metrics.pressure', unit: ' hPa', digits: 1, color: 'var(--chart-pressure)' },
  { key: 'cloudCover', labelKey: 'weather:metrics.cloudCover', unit: '%', digits: 0, color: 'var(--chart-cloud)' },
];

/**
 * Bộ dữ liệu chọn được ở biểu mẫu Xuất dữ liệu (POST /data/exports); nhãn = t(`data:datasets.${code}`).
 * SIMULATION_RESULTS (cần sessionId) xuất từ trang Mô phỏng.
 */
export const EXPORT_FORM_DATASETS = ['OBSERVATIONS', 'INGESTIONS'];

/** Số tỉnh / thành hiện dạng chip ở ô chọn vùng của biểu mẫu xuất; nhiều hơn thì hiện "n tỉnh / thành". */
export const EXPORT_REGION_CHIPS = 4;

/** Bộ dữ liệu có chọn chỉ số thời tiết. */
export const EXPORT_METRIC_DATASETS = ['OBSERVATIONS', 'SIMULATION_RESULTS'];

/** Trạng thái yêu cầu xuất (export_jobs.status); active = đang chờ / đang tạo file (tự làm mới danh sách). */
export const EXPORT_STATUS = {
  PENDING: { labelKey: 'data:exportStatus.PENDING', tone: 'neutral', active: true },
  RUNNING: { labelKey: 'data:exportStatus.RUNNING', tone: 'warning', active: true },
  COMPLETED: { labelKey: 'data:exportStatus.COMPLETED', tone: 'success' },
  FAILED: { labelKey: 'data:exportStatus.FAILED', tone: 'danger' },
  EXPIRED: { labelKey: 'data:exportStatus.EXPIRED', tone: 'neutral' },
};

/** Chu kỳ làm mới danh sách yêu cầu xuất khi còn yêu cầu đang chạy (ms). */
export const EXPORT_POLL_MS = 3000;

/** Tên file dự phòng khi trình duyệt không đọc được Content-Disposition (khớp tên backend đặt). */
export const EXPORT_FILE = {
  PREFIX: 'weathertwin',
  EXTENSION: 'xlsx',
};
