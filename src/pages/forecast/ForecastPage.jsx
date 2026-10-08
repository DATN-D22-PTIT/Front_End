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
import AirQualityCard from './components/AirQualityCard';
import StormBanner from './components/StormBanner';
import MarineCard from './components/MarineCard';
import SunMoonCard from './components/SunMoonCard';
import AgricultureCard from './components/AgricultureCard';
import { useForecast } from './hooks/useForecast';
import { useAirQuality } from './hooks/useAirQuality';
import { useMarine } from './hooks/useMarine';
import { useStorms } from './hooks/useStorms';
import { AIR_QUALITY_ANCHOR } from './constants/airQuality';
import { DEFAULT_HOURLY_METRIC, HOURLY_CHART_ANCHOR } from './constants/hourlyMetrics';
import { provinceCodeOf } from './utils/airQuality';
import './ForecastPage.css';

const TAB_KEYS = ['hourly', 'daily', 'compare'];

/** Vị trí từ response /locations/** của service2 (parentId: mã tỉnh của xã, dùng lấy chất lượng không khí). */
const toLocation = (d) => ({ id: d.locationId, name: d.fullName || d.name, lat: d.lat, lon: d.lon, level: d.level, parentId: d.parentId ?? null });

/**
 * Dự báo thời tiết theo vị trí (Module 2) - dữ liệu thật từ service2; từ service1 (tải riêng, lỗi thì chỉ phần đó báo
 * chưa có dữ liệu, phần còn lại của trang vẫn chạy): chất lượng không khí của tỉnh, biển của tỉnh ven biển, bão / áp
 * thấp nhiệt đới có thể ảnh hưởng tới Việt Nam. Thẻ Mặt trời & Mặt trăng, Nông nghiệp lấy từ dự báo của service2.
 */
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
  const [hourlyMetric, setHourlyMetric] = useState(DEFAULT_HOURLY_METRIC);

  const regionParam = params.get(QUERY_PARAMS.REGION);
  const [location, setLocation] = useState(() =>
    regionParam
      ? { id: regionParam, name: null, lat: null, lon: null, level: null, parentId: null }
      : {
          id: prefs.defaultRegion.code,
          name: prefs.defaultRegion.name,
          lat: prefs.defaultRegion.lat,
          lon: prefs.defaultRegion.lon,
          level: null,
          parentId: null,
        },
  );

  // Bổ sung tên/tâm/cấp (và mã tỉnh của xã) từ service2 khi mới có id (vd. mở link ?region=<mã xã>, vị trí mặc định).
  useEffect(() => {
    if (!location?.id || (location.name && location.lat != null && location.level)) return undefined;
    let active = true;
    forecastApi
      .getLocation(location.id)
      .then((d) => {
        if (active) {
          setLocation((prev) => (prev.id === location.id ? toLocation(d) : prev));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [location?.id, location?.name, location?.lat, location?.level]);

  // Vị trí mặc định của user (backend) khi đã đăng nhập và URL chưa chỉ định.
  useEffect(() => {
    if (!isAuthenticated || regionParam) return undefined;
    let active = true;
    forecastApi
      .getCurrentLocation()
      .then((loc) => {
        if (active && loc) {
          setLocation(toLocation(loc));
          setSource('default');
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAuthenticated, regionParam]);

  const forecast = useForecast(location?.id, reloadKey);
  const airQuality = useAirQuality(provinceCodeOf(location), reloadKey);
  const marine = useMarine(provinceCodeOf(location), reloadKey);
  const storms = useStorms(reloadKey);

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
          changeLocation(toLocation(loc), 'gps');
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

  // Bấm ô chỉ số ở thẻ hiện tại: mở tab theo giờ, chọn đúng chỉ số trên biểu đồ rồi cuộn tới biểu đồ.
  const showHourlyMetric = (metric) => {
    setTab('hourly');
    setHourlyMetric(metric);
    requestAnimationFrame(() =>
      document.getElementById(HOURLY_CHART_ANCHOR)?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
    );
  };

  const scrollToAir = () => document.getElementById(AIR_QUALITY_ANCHOR)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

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

      <StormBanner storms={storms} prefs={prefs} />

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
          {weather.current ? (
            <CurrentHero
              weather={weather}
              prefs={prefs}
              air={airQuality.data?.current}
              onAirClick={scrollToAir}
              activeMetric={tab === 'hourly' ? hourlyMetric : null}
              onMetricClick={showHourlyMetric}
            />
          ) : (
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
            {tab === 'hourly' && (
              <HourlyTab
                weather={weather}
                prefs={prefs}
                airQuality={airQuality}
                metric={hourlyMetric}
                onMetricChange={setHourlyMetric}
              />
            )}
            {tab === 'daily' && <DailyTab weather={weather} prefs={prefs} />}
            {tab === 'compare' && <CompareTab compare={weather.compare} prefs={prefs} />}
          </div>
        </>
      )}

      {forecast.status !== 'loading' && (
        <div id={AIR_QUALITY_ANCHOR} className="mt-4 forecast-anchor">
          <AirQualityCard airQuality={airQuality} />
        </div>
      )}

      {/* Thẻ Biển chỉ có ở tỉnh ven biển (tỉnh không giáp biển: status 'inland' -> không hiện, kể cả khoảng cách) */}
      {forecast.status !== 'loading' && !['none', 'inland'].includes(marine.status) && (
        <div className="mt-4">
          <MarineCard marine={marine} prefs={prefs} />
        </div>
      )}

      {weather && (
        <div className="mt-4 forecast-cards">
          <SunMoonCard weather={weather} location={location} />
          <AgricultureCard weather={weather} prefs={prefs} />
        </div>
      )}
    </div>
  );
}
