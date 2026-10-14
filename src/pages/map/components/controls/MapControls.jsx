import { useTranslation } from 'react-i18next';
import { Tooltip } from 'primereact/tooltip';

/** Nút điều khiển góc phải dưới: phóng to, thu nhỏ, vị trí của tôi, xem toàn quốc. */
export default function MapControls({ map, onLocate, locating, onReset }) {
  const { t } = useTranslation('map');
  return (
    <div className="map-float map-controls">
      <Tooltip target=".map-ctrl" position="left" />
      <button type="button" className="map-ctrl" data-pr-tooltip={t('controls.zoomIn')} aria-label={t('controls.zoomIn')} onClick={() => map?.zoomIn()}>
        <i className="pi pi-plus" />
      </button>
      <button type="button" className="map-ctrl" data-pr-tooltip={t('controls.zoomOut')} aria-label={t('controls.zoomOut')} onClick={() => map?.zoomOut()}>
        <i className="pi pi-minus" />
      </button>
      <span className="map-controls__sep" />
      <button type="button" className="map-ctrl" data-pr-tooltip={t('controls.myLocation')} aria-label={t('controls.myLocation')} onClick={onLocate} disabled={locating}>
        <i className={locating ? 'pi pi-spin pi-spinner' : 'pi pi-map-marker'} />
      </button>
      <button type="button" className="map-ctrl" data-pr-tooltip={t('controls.resetView')} aria-label={t('controls.resetView')} onClick={onReset}>
        <i className="pi pi-globe" />
      </button>
    </div>
  );
}
