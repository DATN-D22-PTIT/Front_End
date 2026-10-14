import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import { regionLabel, unitTypeLabel } from '@/utils/province';
import { formatLayerValue, layerLabel } from '@/constants/mapLayers';
import { formatDayTime } from '@/utils/format';
import PopupHead from './PopupHead';
import ObservedLine from './ObservedLine';
import WeatherSummary from './WeatherSummary';
import AdvisoryForecast from '../advisory/AdvisoryForecast';

/**
 * Popup khi bấm vào một tỉnh (UC1.4) - số liệu thật từ /map/weather/all.
 * commune: { code, name, fullName, value } khi bấm ở mức xã; giá trị lớp hiện theo đơn vị người dùng chọn (UC6.4),
 * khớp với tooltip, chú giải và các ô chỉ số bên dưới.
 * advisory: { data, loading, error } cảnh báo + giờ đi làm 48 giờ tới của tỉnh (mục "48 giờ tới");
 * favorite: { active, busy, onToggle } ngôi sao Địa điểm của tôi (khách bấm thì trang nhắc đăng nhập).
 * showAlerts: false khi người dùng tắt cảnh báo thời tiết (mục "48 giờ tới" chỉ còn giờ đi làm).
 * forecast: { time: Date, value } khi thanh thời gian đang xem một giờ dự báo - giá trị lớp của tỉnh tại giờ đó (giá trị xã
 * của commune cũng là của giờ đó); các ô chỉ số bên dưới vẫn là thời tiết hiện tại.
 */
export default function ProvincePopup({
  province,
  commune,
  metrics,
  observedAt,
  stale,
  layer,
  prefs,
  advisory,
  horizonHours,
  favorite,
  forecast,
  showAlerts = true,
  onForecast,
  onSimulate,
  onClose,
}) {
  const { t } = useTranslation('map');
  const title = commune ? commune.fullName || commune.name : province.name;
  const type = unitTypeLabel(province.type);
  const subtitle = commune
    ? t('popup.provinceSubtitle', { type, name: province.name }).trim()
    : [type, regionLabel(province.region)].filter(Boolean).join(' · ');

  const starLabel = t(favorite?.active ? 'favorites.remove' : 'favorites.add', { name: province.name });
  const star = favorite && (
    <button
      type="button"
      className={`icon-btn icon-btn--sm prov-popup__star ${favorite.active ? 'is-active' : ''}`}
      aria-pressed={Boolean(favorite.active)}
      aria-label={starLabel}
      title={starLabel}
      disabled={favorite.busy}
      onClick={favorite.onToggle}
    >
      <i className={`pi ${favorite.busy ? 'pi-spin pi-spinner' : favorite.active ? 'pi-star-fill' : 'pi-star'} text-12`} />
    </button>
  );

  return (
    <div className="prov-popup">
      <PopupHead title={title} subtitle={subtitle} actions={star} onClose={onClose} />

      {commune?.value != null && layer && (
        <div className="prov-popup__commune">
          {forecast
            ? t('popup.communeValueAt', { layer: layerLabel(layer), name: commune.name, time: formatDayTime(forecast.time) })
            : t('popup.communeValue', { layer: layerLabel(layer), name: commune.name })}{' '}
          <b>{formatLayerValue(layer, commune.value, prefs)}</b>
        </div>
      )}

      {!commune && forecast && layer && (
        <div className="prov-popup__commune prov-popup__forecast">
          <i className="pi pi-clock" aria-hidden="true" />
          {t('popup.provinceValueAt', { layer: layerLabel(layer), time: formatDayTime(forecast.time) })}{' '}
          <b>{formatLayerValue(layer, forecast.value, prefs)}</b>
        </div>
      )}

      {metrics ? (
        <>
          {commune && (
            <div className="prov-popup__section">
              {t('popup.wholeProvince', { type: type.toLowerCase() || t('popup.provinceFallback') })}
            </div>
          )}
          <WeatherSummary metrics={metrics} prefs={prefs} />
          <ObservedLine observedAt={observedAt} stale={stale} />
        </>
      ) : (
        <div className="prov-popup__empty">
          <i className="pi pi-cloud" /> {t('popup.noProvinceData', { name: province.name })}
        </div>
      )}

      {advisory && <AdvisoryForecast state={advisory} prefs={prefs} horizonHours={horizonHours} showAlerts={showAlerts} />}

      <div className="row gap-6px">
        <Button label={t('popup.forecast')} icon="pi pi-calendar" size="small" className="flex-1" onClick={onForecast} />
        {onSimulate && <Button label={t('popup.simulate')} icon="pi pi-sliders-h" size="small" outlined onClick={onSimulate} />}
      </div>
    </div>
  );
}
