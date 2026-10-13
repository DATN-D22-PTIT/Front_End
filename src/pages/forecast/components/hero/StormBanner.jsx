import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Button } from 'primereact/button';
import { ROUTES } from '@/constants/routes';
import { formatNumber, formatTime, formatWind } from '@/utils/format';
import { STORM_ALERT_TONE, STORM_BANNER_MAX, STORM_CATEGORIES } from '../../constants/storm';
import { beaufortLevel } from '../../utils/storm';
import { dayText } from '../../utils/display';
import './StormBanner.css';

/**
 * Băng cảnh báo bão / áp thấp nhiệt đới có thể ảnh hưởng tới Việt Nam (đất liền, Hoàng Sa, Trường Sa hoặc Biển Đông):
 * cấp bão, sức gió mạnh nhất (cấp Beaufort + tốc độ theo đơn vị người dùng), khoảng cách gần nhất, vị trí hiện tại,
 * nút xem đường đi trên trang Bản đồ. Không có bão thì không hiện; API lỗi -> một dòng nhỏ kèm "Thử lại".
 *
 * @param storms kết quả useStorms ({ status, storms, retry })
 */
export default function StormBanner({ storms, prefs }) {
  const { t } = useTranslation('forecast');
  const navigate = useNavigate();
  const { status, retry } = storms;

  if (status === 'error') {
    return (
      <div className="storm-note storm-banners faint text-12">
        <i className="pi pi-info-circle" />
        <span>{t('storm.unavailable')}</span>
        <button type="button" className="storm-note__retry" onClick={retry}>
          {t('common:actions.retry')}
        </button>
      </div>
    );
  }
  if (!storms.storms.length) return null;

  const shown = storms.storms.slice(0, STORM_BANNER_MAX);
  const more = storms.storms.length - shown.length;
  const categoryText = (key) => t(`storm.category.${STORM_CATEGORIES.includes(key) ? key : 'STORM'}`);

  return (
    <div className="stack gap-10 storm-banners">
      {shown.map((s) => {
        const tone = STORM_ALERT_TONE[s.alertLevel] ?? 'warning';
        const wind = s.position?.windKmh ?? s.maxWindKmh;
        const level = beaufortLevel(wind);
        const details = [
          wind != null &&
            (level
              ? t('storm.windLevel', { level, wind: formatWind(wind, prefs.windUnit) })
              : t('storm.wind', { wind: formatWind(wind, prefs.windUnit) })),
          s.nearestDistanceKm != null && t('storm.distance', { km: formatNumber(s.nearestDistanceKm, 0) }),
          s.position?.lat != null &&
            t('storm.position', {
              lat: formatNumber(s.position.lat, 1),
              lon: formatNumber(s.position.lon, 1),
              time: s.positionTime ? `${formatTime(s.positionTime)} ${dayText(s.positionTime)}` : '-',
            }),
        ].filter(Boolean);
        return (
          <div key={s.id} className={`storm-banner storm-banner--${tone}`} role="alert">
            <i className="pi pi-exclamation-triangle storm-banner__icon" />
            <div className="storm-banner__body">
              <b>{t('storm.title', { category: categoryText(s.position?.category ?? s.category), name: s.name })}</b>
              <span className="storm-banner__details">{details.join(' · ')}</span>
              {s.updatedAt && <span className="storm-banner__meta">{t('storm.updated', { time: `${formatTime(s.updatedAt)} ${dayText(s.updatedAt)}` })}</span>}
            </div>
            <Button
              label={t('storm.viewMap')}
              icon="pi pi-map"
              size="small"
              outlined
              className="storm-banner__action"
              onClick={() => navigate(ROUTES.MAP)}
            />
          </div>
        );
      })}
      {more > 0 && <span className="faint text-12">{t('storm.more', { count: more })}</span>}
    </div>
  );
}
