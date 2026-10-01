import i18n from '@/locales/i18n';
import { cssVar } from '@/utils/dom';
import { formatMeasure, tempUnitLabel, toTempUnit, toWindUnit, windUnitLabel } from '@/utils/format';

/**
 * Lớp dữ liệu tô màu trên bản đồ (UC1.2). Thang màu liên tục: stops = [[giá trị, màu], ...].
 * Đây là giá trị mặc định; trang bản đồ ghép với cấu hình từ GET /api/v1/map/config (collection weather_layer_configs).
 * field: tên chỉ số trong /map/weather/all (metrics.*), metricField: tên trường phía backend.
 * labelKey: khóa i18n của tên lớp mặc định; `label` chỉ có khi backend trả về (đã theo Accept-Language).
 */
export const MAP_LAYERS = [
  {
    key: 'temp',
    labelKey: 'map:layers.temp',
    icon: 'pi pi-sun',
    field: 'temp',
    unit: '°C',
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
    key: 'cloud',
    labelKey: 'map:layers.cloud',
    icon: 'pi pi-cloud',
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
    key: 'wind',
    labelKey: 'map:layers.wind',
    icon: 'pi pi-directions',
    field: 'windSpeed',
    unit: 'km/h',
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
    key: 'rain',
    labelKey: 'map:layers.rain',
    icon: 'pi pi-cloud-download',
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
];

export const DEFAULT_LAYER = 'temp';

/** Tên hiển thị của lớp: ưu tiên nhãn backend, không có thì dịch khóa cục bộ (gọi lúc render). */
export const layerLabel = (layer) => layer?.label || (layer?.labelKey ? i18n.t(layer.labelKey) : '');

/**
 * Đơn vị hiển thị của lớp theo tùy chọn người dùng (UC6.4): lớp nhiệt độ / gió đổi sang °F / m/s khi người dùng chọn,
 * còn lại giữ unit của lớp (giá trị lớp từ backend theo °C / km/h).
 */
export function layerUnit(layer, prefs) {
  if (layer?.key === 'temp' && prefs?.tempUnit === 'F') return tempUnitLabel('F');
  if (layer?.key === 'wind' && prefs?.windUnit === 'ms') return windUnitLabel('ms');
  return layer?.unit ?? '';
}

/** Giá trị lớp (°C, km/h... của backend) -> số theo đơn vị layerUnit, chưa làm tròn. Thang màu vẫn tính theo giá trị gốc. */
export function toLayerUnit(layer, value, prefs) {
  if (layer?.key === 'temp') return toTempUnit(value, prefs?.tempUnit);
  if (layer?.key === 'wind') return toWindUnit(value, prefs?.windUnit);
  return value;
}

/** Giá trị lớp kèm đơn vị theo tùy chọn người dùng (vd. '25,3 °C', '77,5 °F', '3,2 m/s'); null -> '-'. */
export const formatLayerValue = (layer, value, prefs, digits = 1) =>
  formatMeasure(toLayerUnit(layer, value, prefs), digits, ` ${layerUnit(layer, prefs)}`);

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
