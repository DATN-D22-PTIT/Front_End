import { Tooltip } from 'primereact/tooltip';

/** Nút điều khiển góc phải dưới: phóng to, thu nhỏ, vị trí của tôi, xem toàn quốc. */
export default function MapControls({ map, onLocate, locating, onReset }) {
  return (
    <div className="map-float map-controls">
      <Tooltip target=".map-ctrl" position="left" />
      <button type="button" className="map-ctrl" data-pr-tooltip="Phóng to" aria-label="Phóng to" onClick={() => map?.zoomIn()}>
        <i className="pi pi-plus" />
      </button>
      <button type="button" className="map-ctrl" data-pr-tooltip="Thu nhỏ" aria-label="Thu nhỏ" onClick={() => map?.zoomOut()}>
        <i className="pi pi-minus" />
      </button>
      <span className="map-controls__sep" />
      <button type="button" className="map-ctrl" data-pr-tooltip="Vị trí của tôi" aria-label="Vị trí của tôi" onClick={onLocate} disabled={locating}>
        <i className={locating ? 'pi pi-spin pi-spinner' : 'pi pi-map-marker'} />
      </button>
      <button type="button" className="map-ctrl" data-pr-tooltip="Xem toàn quốc" aria-label="Xem toàn quốc" onClick={onReset}>
        <i className="pi pi-globe" />
      </button>
    </div>
  );
}
