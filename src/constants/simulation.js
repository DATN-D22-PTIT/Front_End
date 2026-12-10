/**
 * Hằng số trang Mô phỏng what-if (Module 3, simulation-service /api/v1/simulation/**).
 * Khoảng điều chỉnh, giới hạn thời gian / số tỉnh đều lấy từ backend (/simulation/params, /simulation/limits), không đặt ở đây.
 */

/** Thẻ của trang (?tab=) và tham số URL riêng của trang. */
export const SIM_TABS = { EVENTS: 'events', NEW: 'new', SAVED: 'saved' };
export const SIM_TAB_KEYS = [SIM_TABS.EVENTS, SIM_TABS.NEW, SIM_TABS.SAVED];
export const SIM_QUERY = {
  /** Mở chi tiết một phiên mô phỏng: ?session=<id>. */
  SESSION: 'session',
  /** Sửa một kịch bản đã lưu ở thẻ Kịch bản mới: ?scenario=<id>. */
  SCENARIO: 'scenario',
};

/**
 * Đợt thời tiết có thật: các độ mạnh khối không khí lạnh để chọn (1 = như thật, 0 = không có khối khí); khoảng cho phép lấy từ
 * backend (/simulation/events strength).
 */
export const SIM_AS_REAL = 1;
export const EVENT_STRENGTHS = [0, 0.5, SIM_AS_REAL, 1.5];
/** Giờ mở sẵn khi xem kết quả một đợt (không khí lạnh cần thời gian để tràn xuống; giờ đầu chưa có thay đổi). */
export const EVENT_START_INDEX = 48;

/** Vai trò xem được kịch bản / phiên của mọi người (tham số all=true). */
export const SIM_ADMIN_ROLE = 'ADMIN';

/** Loại vùng áp dụng của kịch bản (area.type). */
export const AREA_TYPES = { PROVINCE: 'PROVINCE', ZONE: 'ZONE', CUSTOM: 'CUSTOM' };
export const AREA_TYPE_OPTIONS = [
  { value: AREA_TYPES.PROVINCE, icon: 'pi pi-map-marker' },
  { value: AREA_TYPES.ZONE, icon: 'pi pi-th-large' },
  { value: AREA_TYPES.CUSTOM, icon: 'pi pi-pencil' },
];

/**
 * Cách áp điều chỉnh của kịch bản (mode): SHOCK = áp một lần vào trạng thái ban đầu rồi để model tự tiến triển; SUSTAINED =
 * duy trì điều chỉnh trong vùng kịch bản suốt thời gian mô phỏng.
 */
export const SIM_MODES = { SHOCK: 'SHOCK', SUSTAINED: 'SUSTAINED' };
export const SIM_MODE_OPTIONS = [
  { value: SIM_MODES.SHOCK, icon: 'pi pi-bolt' },
  { value: SIM_MODES.SUSTAINED, icon: 'pi pi-clock' },
];

/** Loại điều chỉnh của tham số (/simulation/params kind): cộng thêm theo đơn vị đo, hoặc theo phần trăm giá trị gốc. */
export const PARAM_KINDS = { DELTA: 'DELTA', PERCENT: 'PERCENT' };

/** Đại lượng cần đổi đơn vị hiển thị theo tùy chọn người dùng (UC6.4). */
export const METRIC_QUANTITY = { TEMP: 'temp', WIND: 'wind' };

/** Tốc độ gió của simulation-service là m/s (như service2); tiện ích định dạng của ứng dụng nhận km/h. */
export const MS_TO_KMH = 3.6;

/** Bảng màu phân kỳ cho chế độ "chênh lệch so với nền": 5 mốc từ giảm mạnh -> không đổi -> tăng mạnh. */
export const DELTA_PALETTES = {
  // Tăng = nóng / mạnh hơn (đỏ), giảm = xanh.
  WARM: ['#1d4ed8', '#93c5fd', '#f1f5f9', '#fca5a5', '#b91c1c'],
  // Tăng = ẩm / mưa / mây nhiều hơn (xanh dương), giảm = nâu khô.
  WET: ['#92400e', '#fcd34d', '#f1f5f9', '#7dd3fc', '#1e40af'],
};

/**
 * Chỉ số dùng ở M3 (cùng tên WeatherMetrics của service2). Đơn vị backend: temp °C, humidity %, precipitation mm/h,
 * windSpeed m/s, pressure hPa (MSL), cloudCover %.
 * param: khóa tham số điều chỉnh tương ứng (/simulation/params, adjustedParams); layerKey: lớp màu của trang Bản đồ
 * (constants/mapLayers) dùng cho chế độ "giá trị mô phỏng"; deltaSpanMin: nửa biên độ nhỏ nhất của thang màu chênh lệch (đơn vị
 * backend); deltaPalette: khóa DELTA_PALETTES; color: màu đường của chỉ số trên biểu đồ.
 */
export const SIM_METRICS = [
  {
    key: 'temp',
    param: 'temperature',
    labelKey: 'weather:metrics.temperature',
    icon: 'pi pi-sun',
    unit: '°C',
    quantity: METRIC_QUANTITY.TEMP,
    digits: 1,
    layerKey: 'temp',
    deltaSpanMin: 0.5,
    deltaPalette: 'WARM',
  },
  {
    key: 'humidity',
    param: 'humidity',
    labelKey: 'weather:metrics.humidity',
    icon: 'pi pi-percentage',
    unit: '%',
    digits: 0,
    layerKey: 'humidity',
    deltaSpanMin: 2,
    deltaPalette: 'WET',
  },
  {
    key: 'precipitation',
    param: 'precipitation',
    labelKey: 'weather:metrics.precipitation',
    icon: 'pi pi-cloud-download',
    unit: 'mm',
    digits: 1,
    layerKey: 'rain',
    deltaSpanMin: 0.5,
    deltaPalette: 'WET',
  },
  {
    key: 'windSpeed',
    param: 'windSpeed',
    labelKey: 'weather:metrics.windSpeed',
    icon: 'pi pi-directions',
    unit: 'm/s',
    quantity: METRIC_QUANTITY.WIND,
    digits: 1,
    layerKey: 'wind',
    deltaSpanMin: 0.5,
    deltaPalette: 'WARM',
  },
  {
    key: 'pressure',
    param: 'pressure',
    labelKey: 'weather:metrics.pressure',
    icon: 'pi pi-gauge',
    unit: 'hPa',
    digits: 1,
    layerKey: 'pressure',
    deltaSpanMin: 1,
    deltaPalette: 'WARM',
  },
  {
    key: 'cloudCover',
    param: 'cloudCover',
    labelKey: 'weather:metrics.cloudCover',
    icon: 'pi pi-cloud',
    unit: '%',
    digits: 0,
    layerKey: 'cloud',
    deltaSpanMin: 4,
    deltaPalette: 'WET',
  },
];

export const DEFAULT_SIM_METRIC = 'temp';

/** Chế độ tô màu bản đồ kết quả: giá trị mô phỏng hoặc chênh lệch mô phỏng - nền. */
export const RESULT_MODES = { PREDICTED: 'predicted', DELTA: 'delta' };

/** Màu đường trên biểu đồ: nền (baseline) và mô phỏng; các tỉnh khi xem trước dữ liệu nền. */
export const SIM_CHART_COLORS = {
  BASELINE: 'var(--viz-1, #2a78d6)',
  PREDICTED: 'var(--viz-2, #eb6834)',
  REGIONS: ['var(--viz-1, #2a78d6)', 'var(--viz-2, #eb6834)', 'var(--viz-3, #1baf7a)'],
};

/** Xem trước dữ liệu nền: vẽ riêng từng tỉnh khi số tỉnh không quá MAX_SERIES, nhiều hơn thì vẽ trung bình. */
export const BASELINE_PREVIEW = { MAX_SERIES: 3, DEBOUNCE_MS: 500, CHART_HEIGHT: 200 };

/** Nguồn số liệu nền theo giờ (/simulation/baseline hours[].source); MISSING: giờ không có số liệu. */
export const BASELINE_SOURCES = {
  FORECAST: { tone: 'brand' },
  FORECAST_ARCHIVE: { tone: 'info' },
  OBSERVED: { tone: 'success' },
  MISSING: { tone: 'neutral' },
};

/** Trạng thái phiên mô phỏng (simulation_sessions.status). */
export const SESSION_STATES = { QUEUED: 'QUEUED', RUNNING: 'RUNNING', COMPLETED: 'COMPLETED', FAILED: 'FAILED' };
export const SESSION_STATUS = {
  QUEUED: { tone: 'neutral', icon: 'pi pi-clock' },
  RUNNING: { tone: 'warning', icon: 'pi pi-spin pi-spinner' },
  COMPLETED: { tone: 'success', icon: 'pi pi-check' },
  FAILED: { tone: 'danger', icon: 'pi pi-times' },
};
export const SESSION_STATUS_KEYS = Object.keys(SESSION_STATUS);
/** Phiên còn đang chạy (cần hỏi lại trạng thái). */
export const ACTIVE_SESSION_STATUSES = [SESSION_STATES.QUEUED, SESSION_STATES.RUNNING];
export const SESSION_DONE = SESSION_STATES.COMPLETED;

/** Lý do chưa chạy được mô phỏng (/simulation/availability reason). */
export const AVAILABILITY_REASONS = { NO_MODEL: 'NO_MODEL', ENGINE_DOWN: 'ENGINE_DOWN', MODEL_NOT_LOADED: 'MODEL_NOT_LOADED' };

/** Model AI mô phỏng (GET /data/models?purpose=SIMULATION): trạng thái được đưa vào ô chọn model. */
export const SIM_MODEL_PURPOSE = 'SIMULATION';
/** Giá trị ô chọn model "model đang triển khai" (không gửi modelVersionId, backend tự chọn model DEPLOYED). */
export const AUTO_MODEL = 'auto';
export const SELECTABLE_MODEL_STATUSES = ['DEPLOYED', 'TESTING'];
export const MODEL_STATUS_TONES = { DEPLOYED: 'success', TESTING: 'info', DRAFT: 'neutral', RETIRED: 'neutral' };
/** Thẻ "Model AI" của trang Dữ liệu & AI (?tab=), nơi đăng ký / triển khai model mô phỏng. */
export const DATA_MODELS_TAB = 'models';

/** Mã lỗi backend khi chạy mô phỏng: chưa có model (409) / máy chủ AI không sẵn sàng (503). */
export const SIM_ERROR_CODES = {
  MODEL_UNAVAILABLE: 'simulation.model.unavailable',
  ENGINE_UNAVAILABLE: 'simulation.engine.unavailable',
  NO_OBSERVATIONS: 'simulation.evaluation.no_observations',
};

/** Chu kỳ hỏi lại (ms): trạng thái phiên đang chạy, danh sách phiên có phiên đang chạy. */
export const SIM_POLL = {
  SESSION_MS: 2000,
  LIST_MS: 5000,
  /** Tệp Excel quá thời gian này chưa xong thì thôi chờ (người dùng tải lại ở Dữ liệu & AI -> Xuất dữ liệu). */
  EXPORT_MAX_MS: 5 * 60 * 1000,
};

/** Xuất kết quả phiên ra Excel (POST /data/exports, dataApi của trang Dữ liệu & AI). */
export const SIM_EXPORT = { DATASET: 'SIMULATION_RESULTS', DONE: 'COMPLETED' };

/** Phân trang danh sách (0-based page, backend tối đa 100). */
export const SIM_PAGE = { SIZE: 10, SIZES: [10, 20, 50] };

/** Giới hạn nhập liệu (khớp kiểm tra phía backend). */
export const SIM_FORM = { NAME_MAX: 200, DESCRIPTION_MAX: 2000, NOTE_MAX: 1000, AREA_NAME_MAX: 100, MIN_POLYGON_POINTS: 3 };

/** Kịch bản mới: bắt đầu từ giờ tròn kế tiếp, kéo dài DEFAULT_HOURS giờ (không vượt maxHours của backend). */
export const SIM_DEFAULTS = { DEFAULT_HOURS: 24, START_OFFSET_HOURS: 1 };

export const HOUR_MS = 3600 * 1000;
export const DAY_MS = 24 * HOUR_MS;

/** Chiều cao biểu đồ nền / mô phỏng của một tỉnh. */
export const REGION_CHART_HEIGHT = 220;

/** Chiều cao tối đa bảng đánh giá theo tỉnh (cuộn bên trong). */
export const EVALUATION_TABLE_HEIGHT = '320px';

/**
 * Bản đồ kết quả: khung nhìn ôm các tỉnh của kịch bản (lề px, zoom tối đa) và kiểu tô tỉnh (độ đậm khi có / không có số
 * liệu, độ dày viền thường / đang chọn).
 */
export const RESULT_MAP = {
  FIT_PADDING: [28, 28],
  FIT_MAX_ZOOM: 7.5,
  FILL_OPACITY: 0.85,
  NO_DATA_OPACITY: 0.25,
  WEIGHT: 1,
  SELECTED_WEIGHT: 2.6,
};
