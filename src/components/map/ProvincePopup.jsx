import { Button } from 'primereact/button';
import WeatherIcon from '@/components/common/WeatherIcon';
import { formatDateTime, formatTemp, formatWind } from '@/utils/format';
import { describeWeather, toDate, windDirectionLabel } from '@/components/map/weatherCode';

const num = (v, digits = 0, unit = '') => (v == null ? '-' : `${Number(v).toLocaleString('vi-VN', { maximumFractionDigits: digits })}${unit}`);

/** Khối chỉ số thời tiết hiện tại (dùng chung cho popup tỉnh và popup địa điểm). */
export function WeatherSummary({ metrics, prefs, compact = false }) {
  const m = metrics || {};
  const cond = describeWeather(m.weatherCode, m.isDay);
  return (
    <>
      {m.weatherCode != null && (
        <div className="row gap-10 prov-popup__cond">
          <WeatherIcon condition={cond.icon} size={34} />
          <span>{cond.label}</span>
        </div>
      )}

      <div className="prov-popup__tiles">
        <div className="prov-tile">
          <i className="pi pi-sun" />
          <b>{formatTemp(m.temp, prefs.tempUnit)}</b>
          <span>Nhiệt độ</span>
        </div>
        <div className="prov-tile">
          <i className="pi pi-percentage" />
          <b>{num(m.humidity, 0, '%')}</b>
          <span>Độ ẩm</span>
        </div>
        <div className="prov-tile">
          <i className="pi pi-directions" />
          <b>{formatWind(m.windSpeed, prefs.windUnit)}</b>
          <span>Gió ({windDirectionLabel(m.windDirection)})</span>
        </div>
      </div>

      <dl className="prov-popup__rows">
        {!compact && m.feelsLike != null && (
          <>
            <dt>Cảm giác như</dt>
            <dd>{formatTemp(m.feelsLike, prefs.tempUnit)}</dd>
          </>
        )}
        {m.windGusts != null && (
          <>
            <dt>Gió giật</dt>
            <dd>{formatWind(m.windGusts, prefs.windUnit)}</dd>
          </>
        )}
        <dt>Lượng mưa</dt>
        <dd className="tone-text-info">{num(m.precipitation, 1, ' mm')}</dd>
        {m.precipitationProbability != null && (
          <>
            <dt>Khả năng mưa</dt>
            <dd>{num(m.precipitationProbability, 0, '%')}</dd>
          </>
        )}
        <dt>Mây che phủ</dt>
        <dd>{num(m.cloudCover, 0, '%')}</dd>
      </dl>
    </>
  );
}

export function PopupHead({ title, subtitle, onClose }) {
  return (
    <div className="prov-popup__head">
      <div style={{ minWidth: 0 }}>
        <div className="prov-popup__name">{title}</div>
        {subtitle && (
          <div className="faint" style={{ fontSize: 11.5 }}>
            {subtitle}
          </div>
        )}
      </div>
      <button type="button" className="icon-btn" style={{ width: 28, height: 28 }} aria-label="Đóng" onClick={onClose}>
        <i className="pi pi-times" style={{ fontSize: 12 }} />
      </button>
    </div>
  );
}

export function ObservedLine({ observedAt, stale }) {
  const d = toDate(observedAt);
  if (!d) return null;
  return (
    <div className={`prov-popup__observed ${stale ? 'is-stale' : ''}`}>
      <i className={stale ? 'pi pi-exclamation-triangle' : 'pi pi-clock'} />
      {stale ? 'Dữ liệu cũ' : 'Dữ liệu'} lúc {formatDateTime(d)} · Open-Meteo
    </div>
  );
}

/**
 * Popup khi bấm vào một tỉnh (UC1.4) - số liệu thật từ /map/weather/all.
 * commune: { code, name, fullName, value } khi bấm ở mức xã.
 */
export default function ProvincePopup({ province, commune, metrics, observedAt, stale, layer, prefs, onForecast, onSimulate, onClose }) {
  const title = commune ? commune.fullName || commune.name : province.name;
  const subtitle = commune ? `${province.type} ${province.name}` : [province.type, province.region].filter(Boolean).join(' · ');

  return (
    <div className="prov-popup">
      <PopupHead title={title} subtitle={subtitle} onClose={onClose} />

      {commune?.value != null && layer && (
        <div className="prov-popup__commune">
          {layer.label} tại {commune.name}: <b>{num(commune.value, 1)} {layer.unit}</b>
        </div>
      )}

      {metrics ? (
        <>
          {commune && <div className="prov-popup__section">Toàn {province.type?.toLowerCase() || 'tỉnh'}</div>}
          <WeatherSummary metrics={metrics} prefs={prefs} />
          <ObservedLine observedAt={observedAt} stale={stale} />
        </>
      ) : (
        <div className="prov-popup__empty">
          <i className="pi pi-cloud" /> Chưa có số liệu thời tiết cho {province.name}.
        </div>
      )}

      <div className="row gap-6px">
        <Button label="Xem dự báo" icon="pi pi-calendar" size="small" className="flex-1" onClick={onForecast} />
        {onSimulate && <Button label="Mô phỏng" icon="pi pi-sliders-h" size="small" outlined onClick={onSimulate} />}
      </div>
    </div>
  );
}
