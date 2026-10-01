import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { useProvinceBoundaries } from '@/hooks/useProvinceBoundaries';
import { usePreferences } from '@/hooks/usePreferences';
import { useToast } from '@/hooks/useToast';
import { QUERY_PARAMS } from '@/constants/routes';
import { getProvinceWeather } from '@/mocks/weatherData';
import { findFeatureAt } from '@/utils/geo';
import { DEFAULT_LOCATION } from '@/constants/location';
import PageLoader from '@/components/ui/PageLoader';
import UnderlineTabs from '@/components/ui/UnderlineTabs';
import LocationBar from './components/LocationBar';
import CurrentHero from './components/CurrentHero';
import HourlyTab from './components/HourlyTab';
import DailyTab from './components/DailyTab';
import CompareTab from './components/CompareTab';
import './ForecastPage.css';

const TAB_KEYS = ['hourly', 'daily', 'compare'];

/** Dự báo thời tiết theo vị trí (Module 2). Vị trí: ?region=mã tỉnh, GPS, hoặc vị trí mặc định. */
export default function ForecastPage() {
  const { geojson, provinces, loading } = useProvinceBoundaries();
  const { prefs, updatePrefs } = usePreferences();
  const toast = useToast();
  const { t } = useTranslation('forecast');
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState('hourly');
  const [source, setSource] = useState('manual');
  const [locating, setLocating] = useState(false);

  if (loading) return <PageLoader message={t('loading')} />;

  const code = params.get(QUERY_PARAMS.REGION) || prefs.defaultRegion.code;
  const province = provinces.find((p) => p.code === code) || provinces.find((p) => p.code === DEFAULT_LOCATION.code);
  const weather = getProvinceWeather(province);

  const changeRegion = (next, from = 'manual') => {
    setSource(from);
    setParams({ [QUERY_PARAMS.REGION]: next });
  };

  const locate = () => {
    if (!navigator.geolocation) {
      toast.warn(t('toast.unsupported'));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        const f = findFeatureAt(geojson, coords.latitude, coords.longitude);
        if (f) changeRegion(f.properties.code, 'gps');
        else toast.info(t('toast.outsideVietnam'));
      },
      () => {
        setLocating(false);
        toast.warn(t('toast.locateFailed'));
      },
      { timeout: 10000 },
    );
  };

  const setDefault = () => {
    updatePrefs({ defaultRegion: { code: province.code, name: province.name, lat: province.lat, lon: province.lon } });
    toast.success(t('toast.defaultSet', { name: province.name }));
  };

  return (
    <div className="page">
      <LocationBar
        province={province}
        provinces={provinces}
        source={source}
        isDefault={prefs.defaultRegion.code === province.code}
        onChange={(c) => changeRegion(c)}
        onLocate={locate}
        locating={locating}
        onSetDefault={setDefault}
      />

      <CurrentHero weather={weather} prefs={prefs} />

      <div className="mt-4">
        <UnderlineTabs tabs={TAB_KEYS.map((key) => ({ key, label: t(`tabs.${key}`) }))} value={tab} onChange={setTab} />
        {tab === 'hourly' && <HourlyTab weather={weather} prefs={prefs} />}
        {tab === 'daily' && <DailyTab weather={weather} prefs={prefs} />}
        {tab === 'compare' && <CompareTab weather={weather} prefs={prefs} />}
      </div>
    </div>
  );
}
