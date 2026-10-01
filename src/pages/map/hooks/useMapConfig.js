import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { mapApi, resolveApiUrl } from '@/services/mapApi';
import { mergeLayerConfig } from '@/constants/mapLayers';
import { DEFAULT_RADAR, DEFAULT_SOVEREIGNTY_LABELS, defaultAttributions } from '@/constants/mapSources';
import { DEFAULT_MAP_CONFIG } from '../constants/mapConfig';

const isLatLng = (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);

function normalize(raw) {
  // spread: chú thích mặc định dịch theo ngôn ngữ hiện tại
  if (!raw) return { ...DEFAULT_MAP_CONFIG };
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
    attributions: attributions.length ? attributions : defaultAttributions(),
    rawLayers: raw.layers,
  };
}

/**
 * Cấu hình bản đồ (GET /map/config). Lỗi mạng thì dùng mặc định để bản đồ vẫn hiển thị được.
 * Backend trả tên lớp / chú giải theo Accept-Language nên tải lại khi đổi ngôn ngữ (giữ cấu hình cũ trong lúc chờ).
 */
export function useMapConfig() {
  const { i18n: inst } = useTranslation();
  const language = inst.resolvedLanguage || inst.language;
  const [raw, setRaw] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    mapApi
      .getConfig(language)
      .then((data) => active && setRaw(data))
      .catch(() => active && setFailed(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [language]);

  // language: chú thích nguồn mặc định được dịch trong normalize
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const config = useMemo(() => normalize(raw), [raw, language]);
  const layers = useMemo(() => mergeLayerConfig(raw?.layers), [raw]);

  return { config, layers, loading, failed };
}
