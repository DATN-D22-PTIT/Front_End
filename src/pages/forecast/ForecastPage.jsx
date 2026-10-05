import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { Button } from 'primereact/button';
import { usePreferences } from '@/hooks/usePreferences';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { QUERY_PARAMS } from '@/constants/routes';
import { forecastApi } from '@/services/forecastApi';
import { getErrorMessage } from '@/utils/apiError';
import PageLoader from '@/components/ui/PageLoader';
import UnderlineTabs from '@/components/ui/UnderlineTabs';
import LocationBar from './components/LocationBar';
import CurrentHero from './components/CurrentHero';
import HourlyTab from './components/HourlyTab';
import DailyTab from './components/DailyTab';
import CompareTab from './components/CompareTab';
import { useForecast } from './hooks/useForecast';
import './ForecastPage.css';

const TAB_KEYS = ['hourly', 'daily', 'compare'];

/** Dự báo thời tiết theo vị trí (Module 2) - dữ liệu thật từ service2. */
export default function ForecastPage() {
  const { prefs, updatePrefs } = usePreferences();
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const { t } = useTranslation('forecast');
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState('hourly');
  const [source, setSource] = useState('manual');
  const [locating, setLocating] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const regionParam = params.get(QUERY_PARAMS.REGION);
  const [location, setLocation] = useState(() =>
    regionParam
      ? { id: regionParam, name: null, lat: null, lon: null, level: null }
      : {
          id: prefs.defaultRegion.code,
          name: prefs.defaultRegion.name,
          lat: prefs.defaultRegion.lat,
          lon: prefs.defaultRegion.lon,
          level: null,
        },
  );

  // Bổ sung tên/tâm từ service2 khi mới có id (vd. mở link ?region=<mã xã>).
  useEffect(() => {
    if (!location?.id || (location.name && location.lat != null)) return undefined;
    let active = true;
    forecastApi
      .getLocation(location.id)
      .then((d) => {
        if (active) {
          setLocation((prev) =>
            prev.id === location.id
              ? { id: d.locationId, name: d.fullName || d.name, lat: d.lat, lon: d.lon, level: d.level }
              : prev,
          );
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [location?.id, location?.name, location?.lat]);

  // Vị trí mặc định của user (backend) khi đã đăng nhập và URL chưa chỉ định.
  useEffect(() => {
    if (!isAuthenticated || regionParam) return undefined;
    let active = true;
    forecastApi
      .getCurrentLocation()
      .then((loc) => {
        if (active && loc) {
          setLocation({ id: loc.locationId, name: loc.fullName || loc.name, lat: loc.lat, lon: loc.lon, level: loc.level });
          setSource('default');
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAuthenticated, regionParam]);

  const forecast = useForecast(location?.id, reloadKey);

  const changeLocation = (loc, from = 'manual') => {
    setSource(from);
    setLocation(loc);
    setParams({ [QUERY_PARAMS.REGION]: loc.id });
    if (isAuthenticated && loc.id) forecastApi.addRecent(loc.id).catch(() => {});
  };

  const locate = () => {
    if (!navigator.geolocation) {
      toast.warn(t('toast.unsupported'));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const loc = await forecastApi.resolveLocation(coords.latitude, coords.longitude);
          changeLocation({ id: loc.locationId, name: loc.fullName || loc.name, lat: loc.lat, lon: loc.lon, level: loc.level }, 'gps');
        } catch (error) {
          toast.info(getErrorMessage(error, t('toast.outsideVietnam')));
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        toast.warn(t('toast.locateFailed'));
      },
      { timeout: 10000 },
    );
  };

  const setDefault = () => {
    updatePrefs({ defaultRegion: { code: location.id, name: location.name, lat: location.lat, lon: location.lon } });
    toast.success(t('toast.defaultSet', { name: location.name }));
  };

  const weather = forecast.weather;
  const noData = weather && (weather.current == null || (weather.warnings || []).includes('NO_DATA'));

  return (
    <div className="page">
      <LocationBar
        location={location}
        source={source}
        isDefault={prefs.defaultRegion.code === location.id}
        onChange={changeLocation}
        onLocate={locate}
        locating={locating}
        onSetDefault={setDefault}
        authenticated={isAuthenticated}
      />

      {forecast.status === 'error' && (
        <div className="panel">
          <div className="panel__body row gap-10 align-items-center flex-wrap">
            <i className="pi pi-exclamation-triangle tone-text-warn" />
            <span className="flex-1">{getErrorMessage(forecast.error, t('errors.load'))}</span>
            <Button label={t('common:actions.retry')} icon="pi pi-refresh" outlined onClick={() => setReloadKey((k) => k + 1)} />
          </div>
        </div>
      )}

      {forecast.status === 'loading' && !weather && <PageLoader message={t('loading')} />}

      {weather && (
        <>
          {weather.current ? <CurrentHero weather={weather} prefs={prefs} /> : (
            <div className="panel">
              <div className="panel__body row gap-10 align-items-center">
                <i className="pi pi-info-circle faint" />
                <span>{t('errors.noData')}</span>
              </div>
            </div>
          )}

          <div className="mt-4">
            <UnderlineTabs tabs={TAB_KEYS.map((key) => ({ key, label: t(`tabs.${key}`) }))} value={tab} onChange={setTab} />
            {noData && (
              <div className="faint text-12-5 mt-2">
                <i className="pi pi-exclamation-circle mr-2" />
                {t('errors.noData')}
              </div>
            )}
            {tab === 'hourly' && <HourlyTab weather={weather} prefs={prefs} />}
            {tab === 'daily' && <DailyTab weather={weather} prefs={prefs} />}
            {tab === 'compare' && <CompareTab compare={weather.compare} prefs={prefs} />}
          </div>
        </>
      )}
    </div>
  );
}
