import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useProvinceBoundaries } from '@/hooks/useProvinceBoundaries';
import { usePreferences } from '@/hooks/usePreferences';
import { useToast } from '@/hooks/useToast';
import { getProvinceWeather } from '@/mocks/weatherData';
import { findFeatureAt } from '@/utils/geo';
import PageLoader from '@/components/ui/PageLoader';
import UnderlineTabs from '@/components/ui/UnderlineTabs';
import LocationBar from '@/pages/forecast/components/LocationBar';
import CurrentHero from '@/pages/forecast/components/CurrentHero';
import HourlyTab from '@/pages/forecast/components/HourlyTab';
import DailyTab from '@/pages/forecast/components/DailyTab';
import CompareTab from '@/pages/forecast/components/CompareTab';
import './forecast.css';

const TABS = [
  { key: 'hourly', label: 'Theo giờ' },
  { key: 'daily', label: '7 ngày' },
  { key: 'compare', label: 'Đối chiếu hôm qua' },
];

/** Dự báo thời tiết theo vị trí (Module 2). Vị trí: ?region=mã tỉnh, GPS, hoặc vị trí mặc định. */
export default function ForecastPage() {
  const { geojson, provinces, loading } = useProvinceBoundaries();
  const { prefs, updatePrefs } = usePreferences();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState('hourly');
  const [source, setSource] = useState('manual');
  const [locating, setLocating] = useState(false);

  if (loading) return <PageLoader message="Đang tải dự báo..." />;

  const code = params.get('region') || prefs.defaultRegion.code;
  const province = provinces.find((p) => p.code === code) || provinces.find((p) => p.code === '01');
  const weather = getProvinceWeather(province);

  const changeRegion = (next, from = 'manual') => {
    setSource(from);
    setParams({ region: next });
  };

  const locate = () => {
    if (!navigator.geolocation) {
      toast.warn('Trình duyệt không hỗ trợ định vị');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        const f = findFeatureAt(geojson, coords.latitude, coords.longitude);
        if (f) changeRegion(f.properties.code, 'gps');
        else toast.info('Vị trí của bạn nằm ngoài lãnh thổ Việt Nam trên bản đồ');
      },
      () => {
        setLocating(false);
        toast.warn('Không lấy được vị trí. Hãy cho phép trình duyệt truy cập vị trí.');
      },
      { timeout: 10000 },
    );
  };

  const setDefault = () => {
    updatePrefs({ defaultRegion: { code: province.code, name: province.name, lat: province.lat, lon: province.lon } });
    toast.success(`Đã đặt ${province.name} làm vị trí mặc định`);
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
        <UnderlineTabs tabs={TABS} value={tab} onChange={setTab} />
        {tab === 'hourly' && <HourlyTab weather={weather} prefs={prefs} />}
        {tab === 'daily' && <DailyTab weather={weather} prefs={prefs} />}
        {tab === 'compare' && <CompareTab weather={weather} prefs={prefs} />}
      </div>
    </div>
  );
}
