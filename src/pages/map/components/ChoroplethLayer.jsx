import { useCallback, useEffect, useRef } from 'react';
import { GeoJSON } from 'react-leaflet';
import L from 'leaflet';
import { colorFor } from '@/constants/mapLayers';

export const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

const fmt = (v) => (Math.abs(v) >= 10 ? Math.round(v) : Math.round(v * 10) / 10).toLocaleString('vi-VN');

/** Nội dung tooltip: tên + giá trị lớp (+ khả năng mưa, hướng gió nếu có). */
export function tooltipHtml(title, layer, v) {
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let html = `<b>${esc(title)}</b>`;
  if (v?.value != null) html += `<br/>${esc(layer.label)}: ${fmt(v.value)} ${esc(layer.unit)}`;
  if (layer.key === 'rain' && v?.probability != null) html += `<br/>Khả năng mưa: ${Math.round(v.probability)}%`;
  return html;
}

/**
 * Lớp GeoJSON tô màu theo giá trị (dùng chung cho tỉnh và xã).
 *
 * @param getValue    (code) => { value, probability? } | undefined
 * @param styleBase   (feature, { selected, hasValue }) => style Leaflet (không gồm fillColor)
 * @param getTitle    (feature) => tên hiển thị ở tooltip
 * @param onSelect    (feature, latlng) => void
 * @param styleKey    giá trị bất kỳ; đổi thì vẽ lại màu (vd. zoom, theme, phiên bản dữ liệu)
 */
export default function ChoroplethLayer({
  data,
  layer,
  getValue,
  styleBase,
  getTitle,
  selectedCode,
  onSelect,
  styleKey,
  hoverStyle,
}) {
  const geoRef = useRef(null);

  const styleFn = useCallback(
    (feature) => {
      const code = feature.properties.code;
      const v = getValue(code);
      const hasValue = v?.value != null;
      return {
        ...styleBase(feature, { selected: code === selectedCode, hasValue }),
        fillColor: hasValue ? colorFor(layer, v.value) : '#9ca3af',
      };
    },
    // styleKey: vẽ lại khi zoom/theme/dữ liệu thay đổi
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [layer, getValue, styleBase, selectedCode, styleKey],
  );

  const latest = useRef({});
  latest.current = { styleFn, layer, getValue, getTitle, onSelect, hoverStyle };

  const onEachFeature = useCallback((feature, lyr) => {
    lyr.bindTooltip(
      () => {
        const { layer: l, getValue: gv, getTitle: gt } = latest.current;
        return tooltipHtml(gt(feature), l, gv(feature.properties.code));
      },
      { sticky: true, direction: 'top', offset: [0, -10], className: 'province-tooltip' },
    );
    lyr.on({
      mouseover: (e) => {
        e.target.setStyle({ ...latest.current.styleFn(feature), ...(latest.current.hoverStyle || {}), color: cssVar('--text') });
      },
      mouseout: (e) => e.target.setStyle(latest.current.styleFn(feature)),
      click: (e) => {
        L.DomEvent.stopPropagation(e);
        latest.current.onSelect?.(feature, e.latlng);
      },
    });
  }, []);

  useEffect(() => {
    const group = geoRef.current;
    if (!group) return;
    group.setStyle(styleFn);
    group.eachLayer((l) => {
      if (l.feature.properties.code === selectedCode) l.bringToFront();
    });
  }, [styleFn, selectedCode]);

  return <GeoJSON ref={geoRef} data={data} style={styleFn} onEachFeature={onEachFeature} />;
}
