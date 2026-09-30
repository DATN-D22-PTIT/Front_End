import { useEffect, useMemo, useState } from 'react';
import { mapApi, resolveApiUrl } from '@/services/mapApi';
import { mergeLayerConfig } from '@/constants/mapLayers';

/** Nhãn chủ quyền mặc định (trùng nội dung backend trả về) khi chưa lấy được cấu hình. */
export const DEFAULT_SOVEREIGNTY_LABELS = [
  { text: 'Quần đảo Hoàng Sa (TP. Đà Nẵng)', lat: 16.5, lon: 112.0, minZoom: 4, kind: 'ARCHIPELAGO' },
  { text: 'Quần đảo Trường Sa (tỉnh Khánh Hòa)', lat: 10.0, lon: 114.3, minZoom: 4, kind: 'ARCHIPELAGO' },
  { text: 'Biển Đông', lat: 13.2, lon: 113.2, minZoom: 4, kind: 'SEA' },
];

const DEFAULT_ATTRIBUTIONS = [
  {
    name: 'OpenStreetMap',
    html: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
  },
  {
    name: 'Ranh giới',
    html: 'Ranh giới: <a href="https://github.com/thanglequoc/vietnamese-provinces-database" target="_blank" rel="noreferrer">thanglequoc</a>, <a href="https://sapnhap.bando.com.vn" target="_blank" rel="noreferrer">sapnhap.bando.com.vn</a>',
  },
  {
    name: 'NamLee1810',
    html: 'Thuộc tính tỉnh: <a href="https://github.com/NamLee1810/vietnam-geojson" target="_blank" rel="noreferrer">NamLee1810</a>',
  },
  {
    name: 'Open-Meteo',
    html: 'Thời tiết: <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> (CC BY 4.0)',
  },
];

const DEFAULT_RADAR = {
  enabled: true,
  metadataUrl: 'https://api.rainviewer.com/public/weather-maps.json',
  colorScheme: 2,
  maxNativeZoom: 7,
  opacity: 0.6,
  attribution: 'Radar: <a href="https://www.rainviewer.com/" target="_blank" rel="noreferrer">RainViewer</a>',
};

export const DEFAULT_MAP_CONFIG = {
  basemap: null, // không có style đã vá chủ quyền thì không hiển thị nền vector bên ngoài
  view: { center: [16.2, 106.3], zoom: 5.5, minZoom: 4, maxZoom: 18, maxBounds: [[3, 98], [25, 122]] },
  communeMinZoom: 9,
  radar: DEFAULT_RADAR,
  sovereigntyLabels: DEFAULT_SOVEREIGNTY_LABELS,
  attributions: DEFAULT_ATTRIBUTIONS,
};

const isLatLng = (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);

function normalize(raw) {
  if (!raw) return DEFAULT_MAP_CONFIG;
  const d = DEFAULT_MAP_CONFIG;
  const v = raw.view || {};
  const basemap = raw.basemap?.styleUrl
    ? {
        ...raw.basemap,
        styleUrl: resolveApiUrl(raw.basemap.styleUrl),
        darkStyleUrl: resolveApiUrl(raw.basemap.darkStyleUrl || raw.basemap.styleUrl),
      }
    : null;
  const labels = Array.isArray(raw.sovereigntyLabels)
    ? raw.sovereigntyLabels.filter((l) => l?.text && Number.isFinite(l.lat) && Number.isFinite(l.lon))
    : [];
  const attributions = Array.isArray(raw.attributions) ? raw.attributions.filter((a) => a?.html) : [];
  if (basemap?.attribution && !attributions.some((a) => a.html === basemap.attribution)) {
    attributions.unshift({ name: basemap.provider || 'basemap', html: basemap.attribution });
  }
  return {
    basemap,
    view: {
      center: isLatLng(v.center) ? v.center : d.view.center,
      zoom: Number.isFinite(v.zoom) ? v.zoom : d.view.zoom,
      minZoom: Number.isFinite(v.minZoom) ? v.minZoom : d.view.minZoom,
      maxZoom: Number.isFinite(v.maxZoom) ? v.maxZoom : d.view.maxZoom,
      maxBounds: Array.isArray(v.maxBounds) && v.maxBounds.every(isLatLng) ? v.maxBounds : d.view.maxBounds,
    },
    communeMinZoom: Number.isFinite(raw.communeMinZoom) ? raw.communeMinZoom : d.communeMinZoom,
    radar: { ...DEFAULT_RADAR, ...(raw.radar || {}) },
    sovereigntyLabels: labels.length ? labels : DEFAULT_SOVEREIGNTY_LABELS,
    attributions: attributions.length ? attributions : DEFAULT_ATTRIBUTIONS,
    rawLayers: raw.layers,
  };
}

/** Cấu hình bản đồ (GET /map/config). Lỗi mạng thì dùng mặc định để bản đồ vẫn hiển thị được. */
export function useMapConfig() {
  const [raw, setRaw] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    mapApi
      .getConfig()
      .then((data) => active && setRaw(data))
      .catch(() => active && setFailed(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const config = useMemo(() => normalize(raw), [raw]);
  const layers = useMemo(() => mergeLayerConfig(raw?.layers), [raw]);

  return { config, layers, loading, failed };
}
