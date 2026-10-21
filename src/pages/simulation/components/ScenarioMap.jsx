import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import { useTheme } from '@/hooks/useTheme';
import { getLayer } from '@/constants/mapLayers';
import { AREA_TYPES, SIM_FORM } from '@/constants/simulation';
import { cssVar } from '@/utils/dom';
import { formatNumber } from '@/utils/format';
import { polygonAreaKm2 } from '@/utils/geo';
import VietnamMap from '@/components/map/VietnamMap';
import DrawLayer from './DrawLayer';

// VietnamMap cần một lớp (chỉ dùng cho tooltip khi có số liệu); bản đồ chọn vùng tô màu bằng fillFor.
const BASE_LAYER = getLayer('temp');

/**
 * Bản đồ chọn vùng áp dụng: tô các tỉnh thuộc vùng (tỉnh đã chọn / thành viên vùng khí hậu / tỉnh giao vùng vẽ), bấm tỉnh để
 * chọn tỉnh hoặc vùng khí hậu chứa tỉnh đó, vẽ vùng tùy chỉnh (DrawLayer), ô tóm tắt vùng (số tỉnh, diện tích).
 */
export default function ScenarioMap({ geojson, provinces, zones, form, affectedCodes, drawing, points, onAddPoint, onFinishDraw, onCancelDraw, onStartDraw, onPatch }) {
  const { t } = useTranslation('simulation');
  const { resolved } = useTheme();

  const fillFor = useCallback(
    (code) => (affectedCodes.has(code) ? cssVar('--sim-area-fill', '#f97316') : cssVar('--map-muted-fill')),
    // resolved: đọc lại biến CSS khi đổi sáng/tối
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [affectedCodes, resolved],
  );

  const onSelect = (code) => {
    if (form.areaType === AREA_TYPES.PROVINCE) onPatch({ regionCode: code });
    if (form.areaType === AREA_TYPES.ZONE) {
      const zone = zones?.find((z) => z.regionCodes?.includes(code));
      if (zone) onPatch({ zoneCode: zone.code });
    }
  };

  const affected = provinces.filter((p) => affectedCodes.has(p.code));
  const area =
    form.areaType === AREA_TYPES.CUSTOM
      ? form.customAreas.reduce((s, a) => s + polygonAreaKm2(a.points), 0)
      : affected.reduce((s, p) => s + (p.area || 0), 0);
  let title = '';
  if (form.areaType === AREA_TYPES.PROVINCE) title = affected[0]?.name || '';
  if (form.areaType === AREA_TYPES.ZONE) title = zones?.find((z) => z.code === form.zoneCode)?.name || '';
  if (form.areaType === AREA_TYPES.CUSTOM) title = t('area.customSummary', { count: form.customAreas.length });

  return (
    <section className="panel sim-map">
      <VietnamMap
        geojson={geojson}
        layer={BASE_LAYER}
        fillFor={fillFor}
        selectedCode={form.areaType === AREA_TYPES.PROVINCE ? form.regionCode : null}
        onSelect={onSelect}
        interactive={!drawing && form.areaType !== AREA_TYPES.CUSTOM}
        theme={resolved}
        className={drawing ? 'vn-map--drawing' : ''}
      >
        <DrawLayer drawing={drawing} points={points} areas={form.areaType === AREA_TYPES.CUSTOM ? form.customAreas : []} onAddPoint={onAddPoint} onFinish={onFinishDraw} />
      </VietnamMap>

      {form.areaType === AREA_TYPES.CUSTOM && (
        <div className="map-float sim-tools">
          {drawing ? (
            <>
              <span className="faint text-12-5">{t('tools.clickToAdd', { count: points.length })}</span>
              <Button label={t('tools.finish')} icon="pi pi-check" size="small" onClick={onFinishDraw} disabled={points.length < SIM_FORM.MIN_POLYGON_POINTS} />
              <Button label={t('tools.cancel')} size="small" text onClick={onCancelDraw} />
            </>
          ) : (
            <Button label={t('area.addArea')} icon="pi pi-pencil" size="small" outlined onClick={onStartDraw} />
          )}
        </div>
      )}

      <div className="map-float sim-area">
        <span className="sim-area__swatch" />
        <div className="stack min-w-0">
          <b>{t('areaInfo.selected', { name: title || '-' })}</b>
          <span className="faint text-12">
            {t('area.provinceCount', { count: affected.length })}
            {area > 0 && ` · ${t('areaInfo.size', { value: `${formatNumber(area, 0)} km²` })}`}
            {form.areaType === AREA_TYPES.CUSTOM && affected.length > 0 && ` · ${t('areaInfo.estimated')}`}
          </span>
        </div>
      </div>
    </section>
  );
}
