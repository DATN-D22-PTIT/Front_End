import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import { ProgressSpinner } from 'primereact/progressspinner';
import ObservedLine from './ObservedLine';
import PopupHead from './PopupHead';
import WeatherSummary from './WeatherSummary';
import { formatNumber } from '@/utils/format';

// Tên đặc khu: map:popup.zones.<specialZone>
const ZONES = ['HOANG_SA', 'TRUONG_SA'];

/**
 * Popup cho kết quả tìm kiếm và vị trí của tôi.
 * info: dữ liệu /geo/reverse hoặc /geo/my-location (province, commune, displayName, address, weather, specialZone...).
 */
export default function PlacePopup({ title, subtitle, info, loading, accuracy, prefs, onForecast, onClose }) {
  const { t } = useTranslation('map');
  const zoneLabel = ZONES.includes(info?.specialZone) ? t(`popup.zones.${info.specialZone}`) : null;
  const location = info
    ? [info.commune?.fullName || info.commune?.name, info.province?.name].filter(Boolean).join(', ')
    : null;
  const heading = title || info?.displayName || location || t('popup.selectedPlace');
  // Không lặp lại cùng địa danh với tên tỉnh viết khác (vd. "TP. Hà Nội" ở tiêu đề và "Hà Nội" ở phụ đề).
  const sub =
    subtitle ||
    (zoneLabel && zoneLabel !== heading ? zoneLabel : null) ||
    (info?.displayName && info.displayName !== heading ? info.displayName : null) ||
    (heading === info?.displayName ? null : location);
  const w = info?.weather;

  return (
    <div className="prov-popup">
      <PopupHead title={heading} subtitle={sub} onClose={onClose} />

      {accuracy > 0 && (
        <div className="prov-popup__commune">
          <i className="pi pi-bullseye" /> {t('popup.accuracy', { value: formatNumber(Math.round(accuracy)) })}
        </div>
      )}

      {loading && (
        <div className="prov-popup__empty">
          <ProgressSpinner className="prov-popup__spinner" strokeWidth="5" /> {t('popup.locating')}
        </div>
      )}

      {!loading && info && info.insideVietnam === false && (
        <div className="prov-popup__empty">
          <i className="pi pi-info-circle" /> {t('popup.outsideVietnam')}
        </div>
      )}

      {!loading && w && (
        <>
          <WeatherSummary metrics={w} prefs={prefs} compact />
          <ObservedLine observedAt={w.observedAt} stale={w.stale} />
        </>
      )}

      {!loading && info && info.insideVietnam !== false && !w && (
        <div className="prov-popup__empty">
          <i className="pi pi-cloud" /> {t('popup.noPlaceData')}
        </div>
      )}

      {info?.province?.code && onForecast && (
        <div className="row gap-6px">
          <Button label={t('popup.forecast')} icon="pi pi-calendar" size="small" className="flex-1" onClick={() => onForecast(info.province.code)} />
        </div>
      )}
    </div>
  );
}
