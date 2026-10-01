import i18n from '@/locales/i18n';

/** Khung nhìn bao cả đất liền, Quần đảo Hoàng Sa và Quần đảo Trường Sa. */
export const VIETNAM_BOUNDS = [
  [6.5, 102.0],
  [23.5, 117.8],
];

/**
 * Nhãn chủ quyền mặc định (trùng nội dung backend trả về) khi chưa lấy được cấu hình.
 * Chữ hiển thị theo khóa textKey (map:sovereignty.*), dịch lúc render.
 */
export const DEFAULT_SOVEREIGNTY_LABELS = [
  { textKey: 'map:sovereignty.hoangSa', lat: 16.5, lon: 112.0, minZoom: 4, kind: 'ARCHIPELAGO' },
  { textKey: 'map:sovereignty.truongSa', lat: 10.0, lon: 114.3, minZoom: 4, kind: 'ARCHIPELAGO' },
  { textKey: 'map:sovereignty.eastSea', lat: 13.2, lon: 113.2, minZoom: 4, kind: 'SEA' },
];

/** Liên kết nguồn dữ liệu bên ngoài (một chỗ duy nhất, dùng cho chú thích nguồn trên mọi bản đồ). */
export const SOURCE_LINKS = {
  osm: 'https://www.openstreetmap.org/copyright',
  provincesDb: 'https://github.com/thanglequoc/vietnamese-provinces-database',
  sapNhap: 'https://sapnhap.bando.com.vn',
  provinceAttributes: 'https://github.com/NamLee1810/vietnam-geojson',
  openMeteo: 'https://open-meteo.com/',
  rainViewer: 'https://www.rainviewer.com/',
  rainViewerMetadata: 'https://api.rainviewer.com/public/weather-maps.json',
  leaflet: 'https://leafletjs.com',
};

const link = (href, text) => `<a href="${href}" target="_blank" rel="noreferrer">${text}</a>`;

/** Các dòng chú thích nguồn, dịch tại thời điểm gọi (theo ngôn ngữ hiện tại). */
export const attributionHtml = {
  osm: () => `© ${link(SOURCE_LINKS.osm, 'OpenStreetMap')}`,
  boundaries: () =>
    `${i18n.t('map:attribution.boundaries')}: ${link(SOURCE_LINKS.provincesDb, 'thanglequoc')}, ${link(SOURCE_LINKS.sapNhap, 'sapnhap.bando.com.vn')}`,
  provinceAttributes: () => `${i18n.t('map:attribution.provinceAttributes')}: ${link(SOURCE_LINKS.provinceAttributes, 'NamLee1810')}`,
  weather: () => `${i18n.t('map:attribution.weather')}: ${link(SOURCE_LINKS.openMeteo, 'Open-Meteo')} (CC BY 4.0)`,
  radar: () => `${i18n.t('map:attribution.radar')}: ${link(SOURCE_LINKS.rainViewer, 'RainViewer')}`,
  leaflet: () => link(SOURCE_LINKS.leaflet, 'Leaflet'),
};

/** Chú thích nguồn mặc định khi chưa lấy được cấu hình bản đồ từ backend. */
export const defaultAttributions = () => [
  { name: 'OpenStreetMap', html: attributionHtml.osm() },
  { name: 'boundaries', html: attributionHtml.boundaries() },
  { name: 'NamLee1810', html: attributionHtml.provinceAttributes() },
  { name: 'Open-Meteo', html: attributionHtml.weather() },
];

/** Radar mưa RainViewer mặc định (backend có thể ghi đè qua /map/config). */
export const DEFAULT_RADAR = {
  enabled: true,
  metadataUrl: SOURCE_LINKS.rainViewerMetadata,
  colorScheme: 2,
  maxNativeZoom: 7,
  opacity: 0.6,
  get attribution() {
    return attributionHtml.radar();
  },
};
