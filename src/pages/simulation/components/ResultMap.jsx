import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Marker, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import { usePreferences } from '@/hooks/usePreferences';
import { useTheme } from '@/hooks/useTheme';
import { RESULT_MAP, RESULT_MODES } from '@/constants/simulation';
import { cssVar } from '@/utils/dom';
import { windArrowAngle } from '@/utils/meteo';
import { windDirectionLabel } from '@/utils/weatherCode';
import VietnamMap from '@/components/map/VietnamMap';
import ChoroplethLayer from '@/pages/map/components/basemap/ChoroplethLayer';
import MapLegend from '@/pages/map/components/layers/MapLegend';
import '@/pages/map/MapPage.css';
import { deltaLayer, formatMetric, metricLabel, metricMeta, predictedLayer, toDisplayDelta, toLayerValue } from '../utils/metrics';

function windIcon(angle, selected) {
  const size = selected ? 26 : 22;
  const stroke = selected ? 'var(--brand)' : 'var(--text)';
  const fill = selected ? 'var(--brand)' : 'var(--surface)';
  return L.divIcon({
    className: 'sim-wind-marker',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<svg viewBox="-10 -10 20 20" width="${size}" height="${size}" style="transform:rotate(${angle}deg)"><path d="M0,-8 L5.5,6 L0,2.5 L-5.5,6 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.4" stroke-linejoin="round"/></svg>`,
  });
}

/** Khung nhìn ôm các tỉnh của kịch bản (khi tập tỉnh đổi). */
function FitToFeatures({ data, fitKey }) {
  const map = useMap();
  useEffect(() => {
    if (!data.features.length) return;
    const bounds = L.geoJSON(data).getBounds();
    if (bounds.isValid()) map.fitBounds(bounds, { padding: RESULT_MAP.FIT_PADDING, maxZoom: RESULT_MAP.FIT_MAX_ZOOM });
    // fitKey: chỉ căn lại khi tập tỉnh đổi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, fitKey]);
  return null;
}

/**
 * Bản đồ kết quả mô phỏng (UC3.3) dựng bằng các khối của trang Bản đồ: các tỉnh của kịch bản tô màu theo chỉ số đang chọn
 * (ChoroplethLayer + MapLegend), tỉnh khác tô nhạt. Khi chọn gió (windSpeed) vẽ thêm mũi tên hướng gió tại tâm từng tỉnh.
 * Chế độ "giá trị mô phỏng" dùng thang màu lớp tương ứng của trang Bản đồ; chế độ "chênh lệch" dùng thang phân kỳ quanh 0
 * theo đơn vị người dùng chọn. Bấm tỉnh để xem biểu đồ của tỉnh đó.
 *
 * @param rows   kết quả của giờ đang xem [{ regionCode, regionName, baseline, predicted }]
 * @param mode   RESULT_MODES
 */
export default function ResultMap({ geojson, rows, metric, mode, selectedCode, onSelect }) {
  const { t } = useTranslation('simulation');
  const { prefs } = usePreferences();
  const { resolved } = useTheme();
  const meta = metricMeta(metric);
  const isDelta = mode === RESULT_MODES.DELTA;

  // Biên độ thang màu chênh lệch = chênh lệch lớn nhất đã xem của chỉ số (chỉ nới ra, không co lại khi phát theo giờ).
  const seenMax = useRef(new Map());
  const maxDelta = useMemo(() => {
    const now = rows.map((r) => Math.abs((r.predicted?.[metric] ?? 0) - (r.baseline?.[metric] ?? r.predicted?.[metric] ?? 0)));
    const max = Math.max(seenMax.current.get(metric) ?? 0, ...now);
    seenMax.current.set(metric, max);
    return max;
  }, [rows, metric]);

  const layer = useMemo(
    () => (isDelta ? deltaLayer(meta, prefs, maxDelta, t('result.deltaLayer', { metric: metricLabel(meta) })) : predictedLayer(meta)),
    [isDelta, meta, prefs, maxDelta, t],
  );

  const byCode = useMemo(() => new Map(rows.map((r) => [r.regionCode, r])), [rows]);
  const codesKey = useMemo(() => [...byCode.keys()].sort().join(','), [byCode]);
  const data = useMemo(() => {
    const codes = new Set(codesKey.split(','));
    return { type: 'FeatureCollection', features: (geojson?.features || []).filter((f) => codes.has(f.properties.code)) };
  }, [geojson, codesKey]);

  const getValue = useCallback(
    (code) => {
      const r = byCode.get(code);
      if (!r) return undefined;
      const p = r.predicted?.[metric];
      const b = r.baseline?.[metric];
      if (isDelta) return { value: p != null && b != null ? toDisplayDelta(meta, p - b, prefs) : null };
      return { value: toLayerValue(meta, p) };
    },
    [byCode, metric, isDelta, meta, prefs],
  );

  const styleBase = useCallback(
    (_feature, { selected, hasValue }) => ({
      fillOpacity: hasValue ? RESULT_MAP.FILL_OPACITY : RESULT_MAP.NO_DATA_OPACITY,
      weight: selected ? RESULT_MAP.SELECTED_WEIGHT : RESULT_MAP.WEIGHT,
      opacity: 1,
      color: selected ? cssVar('--text') : cssVar('--map-stroke'),
    }),
    // resolved: đọc lại biến CSS khi đổi sáng/tối
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [resolved],
  );
  const mutedFill = useCallback(() => cssVar('--map-muted-fill'), [resolved]); // eslint-disable-line react-hooks/exhaustive-deps
  const getTitle = useCallback((f) => byCode.get(f.properties.code)?.regionName || f.properties.name, [byCode]);

  const windMarkers = useMemo(() => {
    if (metric !== 'windSpeed' || !data.features.length) return [];
    return data.features
      .map((f) => {
        const code = f.properties.code;
        const r = byCode.get(code);
        const dir = r?.predicted?.windDirection ?? r?.baseline?.windDirection;
        if (dir == null) return null;
        const center = L.geoJSON(f).getBounds().getCenter();
        const speedTxt = formatMetric(meta, r?.predicted?.windSpeed, prefs);
        return {
          code,
          position: [center.lat, center.lng],
          angle: windArrowAngle(dir),
          label: `${r?.regionName || f.properties.name}: ${speedTxt} · ${windDirectionLabel(dir)} (${Math.round(dir)}°)`,
        };
      })
      .filter(Boolean);
  }, [byCode, data.features, meta, metric, prefs]);

  return (
    <div className="sim-result-map">
      <VietnamMap geojson={geojson} layer={layer} fillFor={mutedFill} interactive={false} theme={resolved}>
        {data.features.length > 0 && (
          <ChoroplethLayer
            key={codesKey}
            data={data}
            layer={layer}
            getValue={getValue}
            styleBase={styleBase}
            getTitle={getTitle}
            selectedCode={selectedCode}
            onSelect={(f) => onSelect(f.properties.code)}
            styleKey={resolved}
            prefs={prefs}
          />
        )}
        {windMarkers.map((m) => (
          <Marker
            key={m.code}
            position={m.position}
            icon={windIcon(m.angle, m.code === selectedCode)}
            eventHandlers={{ click: () => onSelect(m.code) }}
          >
            <Tooltip direction="top" offset={[0, -10]}>{m.label}</Tooltip>
          </Marker>
        ))}
        <FitToFeatures data={data} fitKey={codesKey} />
      </VietnamMap>
      <MapLegend layer={layer} prefs={prefs} />
    </div>
  );
}
