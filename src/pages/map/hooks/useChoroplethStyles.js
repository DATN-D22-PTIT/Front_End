import { useCallback, useMemo } from 'react';
import { cssVar } from '@/utils/dom';
import { HEATMAP } from '../constants/mapConfig';

/**
 * Kiểu tô màu lớp tỉnh / xã theo mức zoom, bản đồ nền và các tỉnh đang hiện lớp xã, cùng độ đậm của bản đồ nhiệt.
 * heatmapShown: bản đồ nhiệt đang hiển thị bên dưới thì lớp tỉnh gần như không tô (HEATMAP.PROVINCE_FILL_OPACITY),
 * chỉ còn viền, tooltip và click.
 */
export function useChoroplethStyles({ zoom, communeMinZoom, shownCommuneProvinces, hasBasemap, resolved, heatmapShown = false }) {
  const shownKey = shownCommuneProvinces.join(',');

  const provinceStyle = useCallback(
    (feature, { selected, hasValue }) => {
      const covered = shownCommuneProvinces.includes(feature.properties.code);
      let fillOpacity;
      if (!hasBasemap) fillOpacity = zoom < 8 ? 0.82 : 0.6;
      else if (zoom < 6) fillOpacity = 0.6;
      else if (zoom < 8) fillOpacity = 0.5;
      else if (zoom < communeMinZoom) fillOpacity = 0.42;
      else fillOpacity = 0.3;
      if (heatmapShown) fillOpacity = HEATMAP.PROVINCE_FILL_OPACITY;
      if (covered) fillOpacity = 0.03;
      if (!hasValue) fillOpacity = Math.min(fillOpacity, 0.2);
      const strong = zoom >= 7 || covered;
      return {
        fillOpacity,
        weight: selected ? 2.6 : strong ? 1.4 : 0.8,
        opacity: 1,
        color: selected ? cssVar('--text') : strong ? cssVar('--map-province-line') : cssVar('--map-stroke'),
      };
    },
    // resolved: đọc lại biến CSS khi đổi sáng/tối
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [zoom, communeMinZoom, shownKey, hasBasemap, resolved, heatmapShown],
  );

  // Zoom lớn: một xã phủ gần hết màn hình và giá trị lưới gần như đồng nhất, nên màu nhạt dần để lộ đường phố.
  const communeFill = zoom >= 13 ? 0.07 : zoom >= 12 ? 0.12 : zoom >= 11 ? 0.2 : zoom >= 10 ? 0.34 : 0.44;
  const communeStyle = useCallback(
    (_feature, { selected, hasValue }) => ({
      fillOpacity: hasValue ? communeFill : 0.02,
      weight: selected ? 2.2 : zoom >= 12 ? 0.8 : 0.5,
      opacity: 1,
      color: selected ? cssVar('--text') : cssVar('--map-commune-line'),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [zoom, communeFill, resolved],
  );

  // Hover: zoom lớn chỉ làm đậm viền, không tô kín (tránh che bản đồ nền).
  const communeHover = useMemo(
    () => (zoom >= 11 ? { weight: 2.4 } : { weight: 1.6, fillOpacity: Math.min(0.6, communeFill + 0.14) }),
    [zoom, communeFill],
  );

  // Bản đồ nhiệt: như lớp tỉnh, phóng to thì nhạt dần để lộ bản đồ nền; không có nền thì đậm hơn.
  const { OPACITY } = HEATMAP;
  const heatmapOpacity = !hasBasemap ? OPACITY.NO_BASEMAP : zoom < 6 ? OPACITY.COUNTRY : zoom < 8 ? OPACITY.REGION : OPACITY.CLOSE;

  return { provinceStyle, communeStyle, communeHover, heatmapOpacity };
}
