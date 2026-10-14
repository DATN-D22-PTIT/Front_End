import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { LAYER_GROUPS, MAP_LAYERS, layerShortLabel } from '@/constants/mapLayers';
import MapLayerButtons from './MapLayerButtons';
import './MapLayerStrip.css';

const EDGE_PX = 12; // lề hai đầu dải (khớp padding của .map-layer-strip)

/**
 * Màn hẹp: dải chip cuộn ngang dưới ô tìm kiếm - 6 lớp chính chọn một lần bấm, cuối dải là chip "⋯ Mở rộng" mở bảng trượt
 * MapLayerSheet (lớp nâng cao, lớp phủ, hiển thị). Lớp đang xem thuộc nhóm nâng cao: chip Mở rộng được tô nổi kèm tên lớp.
 * Đổi lớp thì cuộn dải để chip đang chọn nằm trong khung nhìn.
 *
 * @param sheetOpen  bảng trượt Mở rộng đang mở (aria-expanded)
 * @param onMore     () => void, mở bảng trượt
 */
export default function MapLayerStrip({ layers = MAP_LAYERS, value, onChange, sheetOpen, onMore }) {
  const { t } = useTranslation('map');
  const ref = useRef(null);
  const active = layers.find((l) => l.key === value);
  const activeAdvanced = active?.group === LAYER_GROUPS.ADVANCED ? active : null;
  const advancedName = activeAdvanced ? layerShortLabel(activeAdvanced) : null;

  useEffect(() => {
    const strip = ref.current;
    const chip = strip?.querySelector('.is-active');
    if (!chip) return;
    const start = chip.offsetLeft - EDGE_PX;
    const end = chip.offsetLeft + chip.offsetWidth + EDGE_PX;
    if (start < strip.scrollLeft) strip.scrollLeft = start;
    else if (end > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = end - strip.clientWidth;
  }, [value]);

  return (
    <div ref={ref} className="map-layer-strip">
      <MapLayerButtons layers={layers} value={value} onChange={onChange} variant="strip" label={t('layerPicker.primary')} />
      <button
        type="button"
        className={`map-layer-strip__more ${activeAdvanced ? 'is-active' : ''}`}
        aria-haspopup="dialog"
        aria-expanded={Boolean(sheetOpen)}
        aria-label={advancedName ? t('layerPicker.moreCurrent', { layer: advancedName }) : t('layerPicker.more')}
        onClick={onMore}
      >
        <i className="pi pi-ellipsis-h" aria-hidden="true" />
        <span>{t('layerPicker.more')}</span>
        {advancedName && <span>· {advancedName}</span>}
      </button>
    </div>
  );
}
