import { useCallback, useEffect, useRef } from 'react';
import { GeoJSON } from 'react-leaflet';
import L from 'leaflet';
import i18n from '@/locales/i18n';
import { colorFor, layerLabel, layerUnit, toLayerUnit } from '@/constants/mapLayers';
import { currentIntl } from '@/utils/format';
import { cssVar } from '@/utils/dom';

const fmt = (v) => (Math.abs(v) >= 10 ? Math.round(v) : Math.round(v * 10) / 10).toLocaleString(currentIntl());

/** Nội dung tooltip: tên + giá trị lớp theo đơn vị người dùng chọn (UC6.4) (+ khả năng mưa nếu có). */
function tooltipHtml(title, layer, v, prefs) {
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let html = `<b>${esc(title)}</b>`;
  if (v?.value != null) html += `<br/>${esc(layerLabel(layer))}: ${fmt(toLayerUnit(layer, v.value, prefs))} ${esc(layerUnit(layer, prefs))}`;
  if (layer.key === 'rain' && v?.probability != null) html += `<br/>${esc(i18n.t('weather:metrics.rainChance'))}: ${Math.round(v.probability)}%`;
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
 * @param prefs       tùy chọn người dùng (đơn vị nhiệt / gió của tooltip)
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
  prefs,
}) {
  const geoRef = useRef(null);

  const styleFn = useCallback(
    (feature) => {
      const code = feature.properties.code;
      const v = getValue(code);
      const hasValue = v?.value != null;
      return {
        ...styleBase(feature, { selected: code === selectedCode, hasValue }),
        fillColor: colorFor(layer, v?.value), // không có giá trị: màu --map-no-data
      };
    },
    // styleKey: vẽ lại khi zoom/theme/dữ liệu thay đổi
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [layer, getValue, styleBase, selectedCode, styleKey],
  );

  const latest = useRef({});
  latest.current = { styleFn, layer, getValue, getTitle, onSelect, hoverStyle, prefs };

  const onEachFeature = useCallback((feature, lyr) => {
    lyr.bindTooltip(
      () => {
        const { layer: l, getValue: gv, getTitle: gt, prefs: p } = latest.current;
        return tooltipHtml(gt(feature), l, gv(feature.properties.code), p);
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
