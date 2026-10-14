import { useTranslation } from 'react-i18next';
import { ProgressSpinner } from 'primereact/progressspinner';
import { COMMUTE_DAYS, COMMUTE_VERDICT_TONE } from '../../constants/advisory';
import { commuteVerdictText, commuteWindowLabel, isCommutePast, sortAdvisories } from '../../utils/advisory';
import AdvisoryItem from './AdvisoryItem';

/**
 * Mục "48 giờ tới" của popup tỉnh: cảnh báo của tỉnh và khả năng mưa trong khung giờ đi làm / tan làm hôm nay, ngày mai
 * (GET /map/advisories/{code}, tải khi mở popup). state: { data, loading, error } của useRegionAdvisory.
 * showAlerts = false (người dùng tắt cảnh báo thời tiết): chỉ còn phần giờ đi làm; chưa có số liệu giờ đi làm thì không hiện.
 */
export default function AdvisoryForecast({ state, prefs, horizonHours, showAlerts = true }) {
  const { t } = useTranslation('map');
  const { data, loading, error } = state || {};
  const items = sortAdvisories(data?.items);
  const commute = Array.isArray(data?.commute) ? data.commute : [];
  const days = COMMUTE_DAYS.map((day) => ({ day, rows: commute.filter((c) => c.day === day) })).filter((d) => d.rows.length);
  if (!showAlerts && days.length === 0) return null;

  return (
    <div className="adv-forecast">
      <div className="prov-popup__section">{t('advisory.popup.title', { hours: horizonHours })}</div>

      {showAlerts && !data && loading && (
        <div className="adv-forecast__state" role="status">
          <ProgressSpinner className="prov-popup__spinner" strokeWidth="5" /> {t('advisory.popup.loading')}
        </div>
      )}

      {showAlerts && !data && !loading && (
        <div className="adv-forecast__state">
          <i className="pi pi-info-circle" aria-hidden="true" /> {t(error ? 'advisory.popup.unavailable' : 'advisory.popup.loading')}
        </div>
      )}

      {data && (
        <>
          {!showAlerts ? null : items.length > 0 ? (
            <ul className="adv-forecast__list">
              {items.map((it, i) => (
                <li key={`${it.type}-${it.level}-${it.from}-${i}`}>
                  <AdvisoryItem item={it} prefs={prefs} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="adv-forecast__state tone-text-success">
              <i className="pi pi-check-circle" aria-hidden="true" /> {t('advisory.popup.none')}
            </div>
          )}

          {days.length > 0 && (
            <div className="adv-commute">
              <div className="adv-commute__title">
                <i className="pi pi-briefcase" aria-hidden="true" /> {t('advisory.commute.title')}
              </div>
              {days.map(({ day, rows }) => (
                <div key={day} className="adv-commute__day">
                  <div className="adv-commute__day-label">{t(`advisory.commute.days.${day}`)}</div>
                  <ul className="adv-commute__rows">
                    {rows.map((c) => {
                      const past = day === 'TODAY' && isCommutePast(c);
                      return (
                        <li key={`${c.start}-${c.end}`} className={`adv-commute__row ${past ? 'is-past' : ''}`}>
                          <span className="adv-commute__window">{commuteWindowLabel(c)}</span>
                          <span
                            className={`adv-commute__verdict ${past ? 'faint' : `tone-text-${COMMUTE_VERDICT_TONE[c.verdict] || 'info'}`}`}
                          >
                            {past ? t('advisory.commute.past') : commuteVerdictText(c)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
