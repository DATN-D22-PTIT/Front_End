import { useTranslation } from 'react-i18next';
import Pill from '@/components/ui/Pill';
import { formatDateTime, formatDayTime, formatMeasure, formatWind } from '@/utils/format';
import { toDate } from '@/utils/weatherCode';
import { STORM_ALERT_TONE, STORM_FORECAST_ROWS } from '../../constants/storm';
import { categoryLabel, categoryLevels, categoryTone, coordText, stormWindText } from '../../utils/storm';
import PopupHead from '../place/PopupHead';
import './StormPopup.css';

/**
 * Popup một cơn bão / ATNĐ đang hoạt động (GDACS): cấp hiện tại (thang Việt Nam), mức cảnh báo GDACS, có thể
 * ảnh hưởng Việt Nam (kèm khoảng cách gần nhất tới đất liền / Hoàng Sa / Trường Sa), vị trí và gió hiện tại, gió mạnh
 * nhất, các mốc dự báo kế tiếp. Gió theo đơn vị người dùng chọn (UC6.4) kèm cấp Beaufort.
 */
export default function StormPopup({ storm, prefs, source, onClose }) {
  const { t } = useTranslation('map');
  const pos = storm.position;
  const category = pos.category || storm.category;
  const tone = categoryTone(category);
  const next = storm.track.filter((p) => p.forecast).slice(0, STORM_FORECAST_ROWS);
  const levels = categoryLevels(category);
  const updated = toDate(storm.updatedAt);

  return (
    <div className="prov-popup map-storm-popup">
      <PopupHead
        title={storm.name || t('storm.unnamed')}
        subtitle={t('storm.subtitleActive')}
        onClose={onClose}
      />

      <div className="map-storm-popup__chips">
        <span className={`map-storm-chip map-storm-c--${tone}`}>
          <span className="map-storm-chip__dot" aria-hidden="true" />
          {categoryLabel(category)}
          {levels && <span className="map-storm-chip__levels">{levels}</span>}
        </span>
        {storm.alertLevel && (
          <Pill tone={STORM_ALERT_TONE[storm.alertLevel] || 'neutral'}>
            {t('storm.alert', { level: t(`storm.alertLevels.${storm.alertLevel}`, { defaultValue: storm.alertLevel }) })}
          </Pill>
        )}
      </div>

      {storm.affectsVietnam && (
        <div className="map-storm-popup__impact" role="note">
          <i className="pi pi-exclamation-triangle" aria-hidden="true" />
          <span>
            {storm.nearestDistanceKm != null
              ? t('storm.affectsVietnamDistance', { distance: formatMeasure(storm.nearestDistanceKm, 0, ' km') })
              : t('storm.affectsVietnam')}
          </span>
        </div>
      )}

      <dl className="prov-popup__rows map-storm-popup__rows">
        <dt>{t('storm.position')}</dt>
        <dd>
          {coordText(pos.lat, pos.lon)}
          {pos.at && <span className="map-storm-popup__sub">{formatDateTime(pos.at)}</span>}
        </dd>
        <dt>{t('storm.windNow')}</dt>
        <dd>{stormWindText(pos.windKmh, prefs)}</dd>
        <dt>{t('storm.maxWind')}</dt>
        <dd>{stormWindText(storm.maxWindKmh, prefs)}</dd>
        {!storm.affectsVietnam && storm.nearestDistanceKm != null && (
          <>
            <dt>{t('storm.nearest')}</dt>
            <dd>{formatMeasure(storm.nearestDistanceKm, 0, ' km')}</dd>
          </>
        )}
        {toDate(storm.startedAt) && (
          <>
            <dt>{t('storm.started')}</dt>
            <dd>{formatDateTime(toDate(storm.startedAt))}</dd>
          </>
        )}
      </dl>

      {next.length > 0 && (
        <div className="map-storm-popup__forecast">
          <div className="prov-popup__section">{t('storm.forecastTitle')}</div>
          <ul className="map-storm-fc">
            {next.map((p, i) => (
              <li key={p.time || i} className="map-storm-fc__row">
                <span className="map-storm-fc__time">{formatDayTime(p.at)}</span>
                <span className={`map-storm-fc__cat map-storm-c--${categoryTone(p.category)}`}>
                  <span className="map-storm-chip__dot" aria-hidden="true" />
                  {t(`storm.categoriesShort.${p.category}`, { defaultValue: categoryLabel(p.category) })}
                </span>
                <span className="map-storm-fc__wind">{formatWind(p.windKmh, prefs?.windUnit)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="prov-popup__observed map-storm-popup__source">
        <i className="pi pi-clock" aria-hidden="true" />
        {t('storm.source', { source: source || 'GDACS', time: updated ? formatDateTime(updated) : '-' })}
      </div>
    </div>
  );
}
