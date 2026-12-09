import i18n from '@/locales/i18n';
import { cssVar } from '@/utils/dom';
import { formatMeasure, tempUnitLabel, toTempUnit, toWindUnit, windUnitLabel } from '@/utils/format';

/** Loại đại lượng của lớp: nhiệt độ / gió đổi theo đơn vị người dùng chọn (UC6.4), loại khác giữ unit của lớp. */
export const LAYER_QUANTITY = { TEMP: 'temp', WIND: 'wind' };

/** Nhóm lớp ở bảng Lớp dữ liệu của trang Bản đồ: lớp chính (luôn hiện) và nâng cao (trong phần Mở rộng). */
export const LAYER_GROUPS = { PRIMARY: 'primary', ADVANCED: 'advanced' };

/**
 * Lớp dữ liệu tô màu trên bản đồ (UC1.2). Thang màu liên tục: stops = [[giá trị, màu], ...].
 * Đây là giá trị mặc định; trang bản đồ ghép với cấu hình từ GET /api/v1/map/config (collection weather_layer_configs).
 * field: tên chỉ số trong /map/weather/all (metrics.*), metricField: tên trường phía backend.
 * labelKey: khóa i18n của tên lớp mặc định; `label` chỉ có khi backend trả về (đã theo Accept-Language).
 * quantity: LAYER_QUANTITY (đổi đơn vị theo tùy chọn), digits: số lẻ khi hiện giá trị (mặc định 1),
 * hintKey: dòng giải thích ngắn dưới chú giải (tùy chọn); group: LAYER_GROUPS (lớp chính / nâng cao).
 * Thứ tự là thứ tự trên bảng Lớp dữ liệu: 6 lớp chính rồi 6 lớp nâng cao.
 *
 * Thang màu các lớp mới (lý do chọn mốc):
 * - feelsLike: trùng thang nhiệt độ để so sánh trực tiếp với lớp temp.
 * - humidity: khô (vàng nhạt) -> dễ chịu 50-70 % (xanh lá) -> rất ẩm / bão hòa (xanh dương đậm), mốc 85 % gần ngưỡng nồm ẩm.
 * - dewPoint: < 10 °C khô lạnh, 16 °C bắt đầu oi, 20 °C oi bức, ≥ 24 °C rất oi (thang cảm giác điểm sương thường dùng).
 * - pressure (MSL): thang phân kỳ quanh 1013 hPa; ≤ 990 hPa áp thấp sâu / bão, ≥ 1020 hPa áp cao lạnh mùa đông.
 * - visibility: < 1 km sương mù (tím), 1-4 km mù (vàng), ≥ 10 km tốt (xanh) - khớp ngưỡng sương mù của cảnh báo.
 * - uv: mốc WHO 0-2 thấp, 3-5 trung bình, 6-7 cao, 8-10 rất cao, ≥ 11 cực cao.
 * - gusts: gió giật cấp 6 (~39 km/h) xanh dương, cấp 8 (~62 km/h) tím, ≥ cấp 10 (~89 km/h) đỏ thẫm.
 * - thunder (CAPE): ngưỡng nguy cơ dông của backend 300 / 1000 / 2500 / 3500 J/kg.
 */
export const MAP_LAYERS = [
  {
    key: 'temp',
    labelKey: 'map:layers.temp',
    icon: 'pi pi-sun',
    group: LAYER_GROUPS.PRIMARY,
    field: 'temp',
    unit: '°C',
    quantity: LAYER_QUANTITY.TEMP,
    stops: [
      [-10, '#3b82f6'],
      [0, '#22d3ee'],
      [15, '#4ade80'],
      [25, '#facc15'],
      [32, '#f97316'],
      [45, '#dc2626'],
    ],
    ticks: [-10, 0, 15, 30, 45],
  },
  {
    key: 'rain',
    labelKey: 'map:layers.rain',
    icon: 'pi pi-cloud-download',
    group: LAYER_GROUPS.PRIMARY,
    field: 'precipitation',
    unit: 'mm',
    stops: [
      [0, '#eef2f7'],
      [1, '#bae6fd'],
      [5, '#38bdf8'],
      [15, '#2563eb'],
      [30, '#7c3aed'],
      [50, '#be185d'],
    ],
    ticks: [0, 5, 15, 30, 50],
  },
  {
    key: 'wind',
    labelKey: 'map:layers.wind',
    icon: 'pi pi-directions',
    group: LAYER_GROUPS.PRIMARY,
    field: 'windSpeed',
    unit: 'km/h',
    quantity: LAYER_QUANTITY.WIND,
    stops: [
      [0, '#d1fae5'],
      [10, '#34d399'],
      [20, '#0ea5e9'],
      [30, '#6366f1'],
      [50, '#a21caf'],
    ],
    ticks: [0, 10, 20, 30, 50],
  },
  {
    key: 'cloud',
    labelKey: 'map:layers.cloud',
    icon: 'pi pi-cloud',
    group: LAYER_GROUPS.PRIMARY,
    field: 'cloudCover',
    unit: '%',
    stops: [
      [0, '#e0f2fe'],
      [40, '#a5b4c8'],
      [100, '#475569'],
    ],
    ticks: [0, 25, 50, 75, 100],
  },
  {
    key: 'thunder',
    labelKey: 'map:layers.thunder',
    icon: 'pi pi-bolt',
    group: LAYER_GROUPS.PRIMARY,
    field: 'cape',
    unit: 'J/kg',
    digits: 0,
    hintKey: 'map:layerHints.thunder',
    stops: [
      [0, '#eef2f7'],
      [300, '#a7f3d0'],
      [1000, '#facc15'],
      [2500, '#f97316'],
      [3500, '#dc2626'],
      [5000, '#7e22ce'],
    ],
    ticks: [0, 1000, 2500, 5000],
  },
  {
    key: 'uv',
    labelKey: 'map:layers.uv',
    icon: 'pi pi-shield',
    group: LAYER_GROUPS.PRIMARY,
    field: 'uvIndex',
    unit: '',
    stops: [
      [0, '#4ade80'],
      [3, '#facc15'],
      [6, '#f97316'],
      [8, '#dc2626'],
      [11, '#7e22ce'],
      [14, '#581c87'],
    ],
    ticks: [0, 3, 6, 8, 11, 14],
  },
  {
    key: 'feelsLike',
    labelKey: 'map:layers.feelsLike',
    icon: 'pi pi-user',
    group: LAYER_GROUPS.ADVANCED,
    field: 'feelsLike',
    unit: '°C',
    quantity: LAYER_QUANTITY.TEMP,
    stops: [
      [-10, '#3b82f6'],
      [0, '#22d3ee'],
      [15, '#4ade80'],
      [25, '#facc15'],
      [32, '#f97316'],
      [45, '#dc2626'],
    ],
    ticks: [-10, 0, 15, 30, 45],
  },
  {
    key: 'gusts',
    labelKey: 'map:layers.gusts',
    icon: 'pi pi-forward',
    group: LAYER_GROUPS.ADVANCED,
    field: 'windGusts',
    unit: 'km/h',
    quantity: LAYER_QUANTITY.WIND,
    stops: [
      [0, '#d1fae5'],
      [20, '#34d399'],
      [39, '#0ea5e9'],
      [62, '#6366f1'],
      [89, '#a21caf'],
      [120, '#7f1d1d'],
    ],
    ticks: [0, 30, 60, 90, 120],
  },
  {
    key: 'humidity',
    labelKey: 'map:layers.humidity',
    icon: 'pi pi-percentage',
    group: LAYER_GROUPS.ADVANCED,
    field: 'humidity',
    unit: '%',
    digits: 0,
    stops: [
      [0, '#fef3c7'],
      [30, '#fde68a'],
      [50, '#a7f3d0'],
      [70, '#5eead4'],
      [85, '#38bdf8'],
      [100, '#1d4ed8'],
    ],
    ticks: [0, 25, 50, 75, 100],
  },
  {
    key: 'dewPoint',
    labelKey: 'map:layers.dewPoint',
    icon: 'pi pi-filter',
    group: LAYER_GROUPS.ADVANCED,
    field: 'dewPoint',
    unit: '°C',
    quantity: LAYER_QUANTITY.TEMP,
    stops: [
      [0, '#c4b5fd'],
      [10, '#93c5fd'],
      [16, '#6ee7b7'],
      [20, '#facc15'],
      [24, '#f97316'],
      [28, '#b91c1c'],
    ],
    ticks: [0, 10, 20, 28],
  },
  {
    key: 'pressure',
    labelKey: 'map:layers.pressure',
    icon: 'pi pi-gauge',
    group: LAYER_GROUPS.ADVANCED,
    field: 'pressure',
    unit: 'hPa',
    digits: 0,
    hintKey: 'map:layerHints.pressure',
    stops: [
      [960, '#6d28d9'],
      [990, '#3b82f6'],
      [1005, '#5eead4'],
      [1013, '#fde68a'],
      [1020, '#fb923c'],
      [1035, '#b91c1c'],
    ],
    ticks: [960, 990, 1013, 1035],
  },
  {
    key: 'visibility',
    labelKey: 'map:layers.visibility',
    icon: 'pi pi-eye',
    group: LAYER_GROUPS.ADVANCED,
    field: 'visibility',
    unit: 'km',
    stops: [
      [0, '#7e22ce'],
      [1, '#c084fc'],
      [4, '#fde68a'],
      [10, '#a7f3d0'],
      [20, '#34d399'],
      [30, '#0f766e'],
    ],
    ticks: [0, 4, 10, 20, 30],
  },
];

export const DEFAULT_LAYER = 'temp';

/** Tên hiển thị của lớp: ưu tiên nhãn backend, không có thì dịch khóa cục bộ (gọi lúc render). */
export const layerLabel = (layer) => layer?.label || (layer?.labelKey ? i18n.t(layer.labelKey) : '');

/**
 * Tên ngắn của lớp cho nút / ô chọn lớp (vd. 'Nguy cơ dông' thay vì nhãn backend 'Nguy cơ dông (CAPE)'): khóa i18n cục bộ,
 * không có thì dùng layerLabel. Chú giải, tooltip, popup vẫn dùng layerLabel.
 */
export const layerShortLabel = (layer) => (layer?.labelKey ? i18n.t(layer.labelKey) : layerLabel(layer));

/**
 * Đơn vị hiển thị của lớp theo tùy chọn người dùng (UC6.4): lớp nhiệt độ (nhiệt độ, cảm giác, điểm sương) / gió (gió,
 * gió giật) đổi sang °F / m/s khi người dùng chọn, còn lại giữ unit của lớp (giá trị lớp từ backend theo °C / km/h).
 */
/**
 * Chỉ số đi kèm giá trị lớp ở chú thích khi rê chuột (khớp WeatherLayers.EXTRAS của service1, trường `extra` của
 * GET /map/weather): field -> nhãn (weather:metrics.*) và loại đơn vị ('temp' | 'wind' | '%').
 */
export const LAYER_EXTRAS = {
  temp: ['feelsLike', 'humidity'],
  feelsLike: ['temp', 'humidity'],
  wind: ['windGusts'],
  gusts: ['windSpeed'],
  humidity: ['temp', 'dewPoint'],
  dewPoint: ['temp', 'humidity'],
  cloud: ['precipitationProbability'],
  uv: ['cloudCover'],
};

export const EXTRA_FIELDS = {
  temp: { labelKey: 'weather:metrics.temperature', kind: 'temp' },
  feelsLike: { labelKey: 'weather:metrics.feelsLike', kind: 'temp' },
  dewPoint: { labelKey: 'weather:metrics.dewPoint', kind: 'temp' },
  humidity: { labelKey: 'weather:metrics.humidity', kind: '%' },
  windGusts: { labelKey: 'weather:metrics.windGusts', kind: 'wind' },
  windSpeed: { labelKey: 'weather:metrics.windSpeed', kind: 'wind' },
  precipitationProbability: { labelKey: 'weather:metrics.rainChance', kind: '%' },
  cloudCover: { labelKey: 'weather:metrics.cloudCover', kind: '%' },
};

export function layerUnit(layer, prefs) {
  if (layer?.quantity === LAYER_QUANTITY.TEMP && prefs?.tempUnit === 'F') return tempUnitLabel('F');
  if (layer?.quantity === LAYER_QUANTITY.WIND && prefs?.windUnit === 'ms') return windUnitLabel('ms');
  return layer?.unit ?? '';
}

/** Giá trị lớp (°C, km/h... của backend) -> số theo đơn vị layerUnit, chưa làm tròn. Thang màu vẫn tính theo giá trị gốc. */
export function toLayerUnit(layer, value, prefs) {
  if (layer?.quantity === LAYER_QUANTITY.TEMP) return toTempUnit(value, prefs?.tempUnit);
  if (layer?.quantity === LAYER_QUANTITY.WIND) return toWindUnit(value, prefs?.windUnit);
  return value;
}

/**
 * Giá trị lớp kèm đơn vị theo tùy chọn người dùng (vd. '25,3 °C', '77,5 °F', '3,2 m/s', '1.008 hPa'); null -> '-'.
 * digits mặc định theo lớp (layer.digits, không có thì 1); lớp không có đơn vị (chỉ số UV) chỉ hiện số.
 */
export function formatLayerValue(layer, value, prefs, digits = layer?.digits ?? 1) {
  const unit = layerUnit(layer, prefs);
  return formatMeasure(toLayerUnit(layer, value, prefs), digits, unit ? ` ${unit}` : '');
}

/** Tiêu đề chú giải: 'Nhiệt độ (°C)'; lớp không có đơn vị (chỉ số UV) chỉ có tên. */
export function layerTitle(layer, prefs) {
  const unit = layerUnit(layer, prefs);
  return unit ? `${layerLabel(layer)} (${unit})` : layerLabel(layer);
}

export const getLayer = (key, layers = MAP_LAYERS) => layers.find((l) => l.key === key) || layers[0];

const isHex = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
const validStops = (stops) =>
  Array.isArray(stops) &&
  stops.length >= 2 &&
  stops.every((s) => Array.isArray(s) && Number.isFinite(Number(s[0])) && isHex(s[1]));

/**
 * Ghép cấu hình lớp từ backend (label, unit, metricField, stops, ticks) vào giá trị mặc định.
 * Giữ nguyên thứ tự và icon cục bộ; trường backend thiếu/không hợp lệ thì dùng mặc định.
 * Backend luôn trả mọi lớp đang bật (lớp mặc định chưa có trong DB cũng được bổ sung), nên lớp cục bộ vắng mặt
 * là lớp quản trị viên đã tắt (active = false, /map/weather trả 400) và bị ẩn; không còn lớp nào thì dùng mặc định.
 */
export function mergeLayerConfig(serverLayers) {
  if (!Array.isArray(serverLayers) || serverLayers.length === 0) return MAP_LAYERS;
  const merged = MAP_LAYERS.flatMap((base) => {
    const s = serverLayers.find((x) => x?.key === base.key);
    if (!s) return [];
    const stops = validStops(s.stops)
      ? s.stops.map(([v, c]) => [Number(v), c]).sort((a, b) => a[0] - b[0])
      : base.stops;
    const min = stops[0][0];
    const max = stops[stops.length - 1][0];
    const ticks =
      Array.isArray(s.ticks) && s.ticks.length
        ? s.ticks.map(Number).filter((t) => Number.isFinite(t) && t >= min && t <= max)
        : base.ticks.filter((t) => t >= min && t <= max);
    return [
      {
        ...base,
        label: s.label || s.name || undefined,
        unit: s.unit || base.unit,
        metricField: s.metricField || base.field,
        stops,
        ticks: ticks.length ? ticks : [min, max],
      },
    ];
  });
  return merged.length ? merged : MAP_LAYERS;
}

const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/**
 * Nội suy màu tuyến tính giữa các mốc. Không có giá trị: màu token --map-no-data (đổi theo sáng/tối;
 * Leaflet vẽ canvas nên cần giá trị màu thật, không dùng được chuỗi var()).
 */
export function colorFor(layer, value) {
  if (value == null || Number.isNaN(value)) return cssVar('--map-no-data', '#9ca3af');
  const { stops } = layer;
  if (value <= stops[0][0]) return stops[0][1];
  if (value >= stops[stops.length - 1][0]) return stops[stops.length - 1][1];
  const i = stops.findIndex(([v]) => v > value);
  const [v0, c0] = stops[i - 1];
  const [v1, c1] = stops[i];
  const t = (value - v0) / (v1 - v0);
  const a = hexToRgb(c0);
  const b = hexToRgb(c1);
  const mix = a.map((x, k) => Math.round(x + (b[k] - x) * t));
  return `rgb(${mix.join(',')})`;
}

/** CSS linear-gradient cho chú giải, vị trí mốc theo tỷ lệ giá trị. */
export function legendGradient(layer) {
  const min = layer.stops[0][0];
  const max = layer.stops[layer.stops.length - 1][0];
  const parts = layer.stops.map(([v, c]) => `${c} ${(((v - min) / (max - min)) * 100).toFixed(1)}%`);
  return `linear-gradient(90deg, ${parts.join(', ')})`;
}

export function tickPosition(layer, value) {
  const min = layer.stops[0][0];
  const max = layer.stops[layer.stops.length - 1][0];
  return ((value - min) / (max - min)) * 100;
}
