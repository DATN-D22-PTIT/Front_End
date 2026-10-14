import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import WeatherIcon from '@/components/ui/WeatherIcon';
import { formatNumber, formatTemp } from '@/utils/format';
import { describeWeather } from '@/utils/weatherCode';
import { FAVORITE_ADVISORY_ICONS } from '../../constants/advisory';
import { advisoryTitle, sortAdvisories } from '../../utils/advisory';
import AdvisoryIcon from '../advisory/AdvisoryIcon';
import LoginHint from './LoginHint';

/**
 * Nội dung bảng "Địa điểm của tôi": tỉnh yêu thích kèm thời tiết hiện tại (đơn vị theo tùy chọn, UC6.4) và icon cảnh báo;
 * bấm một tỉnh để bay tới và mở popup. Khách: lời nhắc đăng nhập.
 * favorites: kết quả useFavorites(); advisoryByRegion: cảnh báo toàn quốc (dự phòng khi response thiếu advisories);
 * showAdvisories: false khi người dùng tắt "Cảnh báo thời tiết" (không hiện icon cảnh báo, giống huy hiệu / popup tỉnh).
 */
export default function FavoritesList({ favorites, advisoryByRegion, showAdvisories = true, prefs, nameOf, onSelect }) {
  const { t } = useTranslation('map');

  if (favorites.initializing || favorites.loading) {
    return (
      <div className="dock-state" role="status">
        <i className="pi pi-spin pi-spinner" aria-hidden="true" /> {t('favorites.loading')}
      </div>
    );
  }
  if (!favorites.enabled) {
    return (
      <div className="dock-state">
        <i className="pi pi-star" aria-hidden="true" />
        <LoginHint text={t('favorites.guest')} />
      </div>
    );
  }
  if (!favorites.data) {
    return (
      <div className="dock-state">
        <i className="pi pi-info-circle" aria-hidden="true" />
        <span className="flex-1">{t('favorites.error')}</span>
        <Button label={t('common:actions.retry')} size="small" text className="dock-state__action" onClick={favorites.reload} />
      </div>
    );
  }
  if (!favorites.regions.length) {
    return (
      <div className="dock-state">
        <i className="pi pi-star" aria-hidden="true" /> {t('favorites.empty')}
      </div>
    );
  }

  return (
    <ul className="dock-list">
      {favorites.regions.map((r) => {
        const w = r.weather || {};
        const cond = w.weatherCode != null ? describeWeather(w.weatherCode, w.isDay) : null;
        const advisories = showAdvisories
          ? sortAdvisories(Array.isArray(r.advisories) ? r.advisories : advisoryByRegion[r.regionCode]?.items)
          : [];
        const name = r.regionName || nameOf(r.regionCode);
        const meta = [
          cond?.label,
          w.precipitationProbability != null ? t('favorites.rainChance', { value: formatNumber(w.precipitationProbability, 0) }) : null,
        ].filter(Boolean);
        return (
          <li key={r.regionCode}>
            <button type="button" className="dock-row fav-row" title={t('favorites.open', { name })} onClick={() => onSelect(r.regionCode)}>
              {cond ? (
                <WeatherIcon condition={cond.icon} size={28} />
              ) : (
                <i className="pi pi-cloud fav-row__placeholder" aria-hidden="true" />
              )}
              <span className="fav-row__body">
                <span className="fav-row__name">{name}</span>
                <span className="fav-row__meta">{meta.length ? meta.join(' · ') : t('favorites.noWeather')}</span>
              </span>
              <span className="fav-row__side">
                <b className="fav-row__temp">{formatTemp(w.temp, prefs.tempUnit)}</b>
                {advisories.length > 0 && (
                  <span className="fav-row__advisories">
                    {advisories.slice(0, FAVORITE_ADVISORY_ICONS).map((a, i) => (
                      <AdvisoryIcon key={`${a.type}-${a.level}-${i}`} type={a.type} level={a.level} label={advisoryTitle(a)} small />
                    ))}
                    {advisories.length > FAVORITE_ADVISORY_ICONS && (
                      <span className="fav-row__more">{t('favorites.moreAdvisories', { count: advisories.length - FAVORITE_ADVISORY_ICONS })}</span>
                    )}
                  </span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
