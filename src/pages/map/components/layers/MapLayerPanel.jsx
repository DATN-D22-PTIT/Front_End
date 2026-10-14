import { forwardRef, useId } from 'react';
import { useTranslation } from 'react-i18next';
import { LAYER_GROUPS, MAP_LAYERS, layerShortLabel } from '@/constants/mapLayers';
import MapLayerButtons from './MapLayerButtons';
import MapLayerExtras from './MapLayerExtras';
import './MapLayerPanel.css';

/**
 * Màn rộng: bảng "Lớp dữ liệu" ở đầu cột trái bản đồ (trên bảng Cảnh báo | Địa điểm của tôi). 6 lớp chính chọn một lần bấm
 * (lưới 3 × 2); dòng "Mở rộng" (thu gọn mặc định, trang nhớ trạng thái) mở ngay trong bảng phần MapLayerExtras: lớp nâng
 * cao, lớp phủ, hiển thị. Lớp đang xem thuộc nhóm nâng cao mà bảng đang thu gọn: dòng "Đang xem: …" dưới lưới.
 *
 * @param expanded          phần Mở rộng đang mở
 * @param onToggleExpanded  () => void
 * @param overlays, onToggle  công tắc lớp phủ / hiển thị (xem MapLayerExtras)
 */
const MapLayerPanel = forwardRef(function MapLayerPanel(
  { value, onChange, layers = MAP_LAYERS, overlays, onToggle, expanded, onToggleExpanded },
  ref,
) {
  const { t } = useTranslation('map');
  const id = useId();
  const active = layers.find((l) => l.key === value);
  const activeAdvanced = active?.group === LAYER_GROUPS.ADVANCED ? active : null;
  const moreLabel = t(expanded ? 'layerPicker.less' : 'layerPicker.more');

  return (
    <section ref={ref} className={`map-layer-panel ${expanded ? 'is-expanded' : ''}`} aria-labelledby={`${id}-title`}>
      <div className="map-float__title" id={`${id}-title`}>
        {t('layerPicker.title')}
      </div>
      <MapLayerButtons layers={layers} value={value} onChange={onChange} variant="grid" label={t('layerPicker.primary')} />
      {activeAdvanced && !expanded && (
        <div className="map-layer-panel__current">
          <i className={activeAdvanced.icon} aria-hidden="true" />
          <span>{t('layerPicker.current', { layer: layerShortLabel(activeAdvanced) })}</span>
        </div>
      )}
      <button
        type="button"
        className="map-layer-panel__more"
        aria-expanded={Boolean(expanded)}
        aria-controls={expanded ? `${id}-extras` : undefined}
        onClick={onToggleExpanded}
      >
        <span>{moreLabel}</span>
        <i className={`pi ${expanded ? 'pi-chevron-up' : 'pi-chevron-down'}`} aria-hidden="true" />
      </button>
      {expanded && (
        <div id={`${id}-extras`} className="map-layer-panel__extras">
          <MapLayerExtras value={value} onChange={onChange} layers={layers} overlays={overlays} onToggle={onToggle} />
        </div>
      )}
    </section>
  );
});

export default MapLayerPanel;
