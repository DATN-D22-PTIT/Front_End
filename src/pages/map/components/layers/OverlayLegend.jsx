import { legendGradient, tickPosition } from '@/constants/mapLayers';
import { formatNumber } from '@/utils/format';

/**
 * Một mục chú giải gọn của lớp phủ đang bật (utils/overlayLegend): tiêu đề + thang màu liên tục (scale: { stops, ticks })
 * hoặc danh sách ô màu (items: chấm / ô vuông theo lớp màu của mục, nét liền / nét đứt / vùng của đường đi bão).
 * note: giải thích thêm, hiện khi rê chuột vào mục (title).
 */
export default function OverlayLegend({ icon, title, items, scale, note }) {
  return (
    <div className={`map-legend__overlay ${scale ? 'map-legend__overlay--scale' : ''}`} title={note || undefined}>
      <div className="map-legend__subtitle">
        {icon && <i className={icon} aria-hidden="true" />}
        {title}
      </div>
      {scale && (
        <>
          <div className="map-legend__bar map-legend__bar--thin" style={{ background: legendGradient(scale) }} />
          <div className="map-legend__ticks">
            {scale.ticks.map((tick) => (
              <span key={tick} style={{ left: `${tickPosition(scale, tick)}%` }}>
                {formatNumber(tick, 2)}
              </span>
            ))}
          </div>
        </>
      )}
      {items && (
        <ul className="map-legend__chips">
          {items.map((it) => (
            <li key={it.key}>
              <span className={`map-legend__swatch map-legend__swatch--${it.swatch} ${it.className || ''}`} aria-hidden="true" />
              {it.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
