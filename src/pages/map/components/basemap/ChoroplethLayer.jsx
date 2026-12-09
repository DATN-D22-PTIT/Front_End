import { useCallback, useEffect, useRef } from 'react';
import { GeoJSON } from 'react-leaflet';
import L from 'leaflet';
import i18n from '@/locales/i18n';
import { EXTRA_FIELDS, LAYER_EXTRAS, LAYER_QUANTITY, colorFor, layerLabel, layerUnit, toLayerUnit } from '@/constants/mapLayers';
import { currentIntl, tempUnitLabel, toTempUnit, toWindUnit, windUnitLabel } from '@/utils/format';
import { windDirectionLabel } from '@/utils/weatherCode';
import { cssVar } from '@/utils/dom';

const fmt = (v) => (Math.abs(v) >= 10 ? Math.round(v) : Math.round(v * 10) / 10).toLocaleString(currentIntl());

/** Một chỉ số đi kèm theo đơn vị người dùng chọn: nhiệt độ (°C / °F), gió (km/h / m/s), phần trăm. */
function extraText(field, value, prefs) {
  const kind = EXTRA_FIELDS[field]?.kind;
  if (kind === 'temp') return `${fmt(toTempUnit(value, prefs?.tempUnit))} ${tempUnitLabel(prefs?.tempUnit)}`;
  if (kind === 'wind') return `${fmt(toWindUnit(value, prefs?.windUnit))} ${windUnitLabel(prefs?.windUnit)}`;
  return `${Math.round(value)}%`;
}

/**
 * Nội dung tooltip: tên + giá trị lớp theo đơn vị người dùng chọn (UC6.4) + hướng gió (lớp gió / gió giật) + khả năng mưa
 * (lớp mưa) + chỉ số đi kèm của lớp (LAYER_EXTRAS: cảm giác như, gió giật...); timeLabel: giờ dự báo đang xem của thanh
 * thời gian (null = hiện tại, không ghi).
 */
function tooltipHtml(title, layer, v, prefs, timeLabel) {
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let html = `<b>${esc(title)}</b>`;
  const unit = layerUnit(layer, prefs);
  if (v?.value != null) html += `<br/>${esc(layerLabel(layer))}: ${fmt(toLayerUnit(layer, v.value, prefs))}${unit ? ` ${esc(unit)}` : ''}`;
  if (layer.quantity === LAYER_QUANTITY.WIND && v?.windDirection != null) {
    html += `<br/>${esc(i18n.t('weather:metrics.windDirection'))}: ${esc(windDirectionLabel(v.windDirection))} (${Math.round(v.windDirection)}°)`;
  }
  if (layer.key === 'rain' && v?.probability != null) html += `<br/>${esc(i18n.t('weather:metrics.rainChance'))}: ${Math.round(v.probability)}%`;
  (LAYER_EXTRAS[layer.key] || []).forEach((field) => {
    const x = v?.extra?.[field];
    if (x != null) html += `<br/>${esc(i18n.t(EXTRA_FIELDS[field].labelKey))}: ${esc(extraText(field, x, prefs))}`;
  });
  if (timeLabel) html += `<br/><span class="province-tooltip__time">${esc(i18n.t('map:timeline.tooltipAt', { time: timeLabel }))}</span>`;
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
 * @param timeLabel   giờ dự báo đang xem (thanh thời gian), ghi thêm ở tooltip; null = hiện tại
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
  timeLabel = null,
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
  latest.current = { styleFn, layer, getValue, getTitle, onSelect, hoverStyle, prefs, timeLabel };

  const onEachFeature = useCallback((feature, lyr) => {
    lyr.bindTooltip(
      () => {
        const { layer: l, getValue: gv, getTitle: gt, prefs: p, timeLabel: tl } = latest.current;
        return tooltipHtml(gt(feature), l, gv(feature.properties.code), p, tl);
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
