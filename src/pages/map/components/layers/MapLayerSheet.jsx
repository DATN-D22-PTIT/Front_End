import { useTranslation } from 'react-i18next';
import { Sidebar } from 'primereact/sidebar';
import MapLayerExtras from './MapLayerExtras';

/**
 * Màn hẹp: phần "Mở rộng" của Lớp dữ liệu (MapLayerExtras: lớp nâng cao, lớp phủ, hiển thị) trong bảng trượt từ dưới lên;
 * mở bằng chip "⋯ Mở rộng" cuối dải lớp chính (MapLayerStrip). Chọn một lớp thì trang đóng bảng để xem bản đồ.
 *
 * @param extrasProps  props của MapLayerExtras (value, onChange, layers, overlays, onToggle)
 */
export default function MapLayerSheet({ visible, onHide, extrasProps }) {
  const { t } = useTranslation('map');
  return (
    <Sidebar
      visible={Boolean(visible)}
      position="bottom"
      onHide={onHide}
      className="map-sheet"
      blockScroll
      header={
        <span className="map-sheet__title">
          <i className="pi pi-clone" aria-hidden="true" />
          {t('layerPicker.title')}
        </span>
      }
    >
      <div className="map-sheet__extras">
        <MapLayerExtras {...extrasProps} />
      </div>
    </Sidebar>
  );
}
