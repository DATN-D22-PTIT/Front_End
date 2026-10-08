import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AutoComplete } from 'primereact/autocomplete';
import { Button } from 'primereact/button';
import Pill from '@/components/ui/Pill';
import { forecastApi } from '@/services/forecastApi';

const MIN_QUERY = 2;

const toOption = (r) => ({
  id: r.locationId,
  name: r.fullName || r.name,
  level: r.level,
  lat: r.lat,
  lon: r.lon,
  parentId: r.parentId ?? null, // mã tỉnh của xã (lấy chất lượng không khí theo tỉnh)
});

/**
 * Thanh chọn vị trí dự báo (UC2.1/UC2.2):
 *  - gõ >= 2 ký tự: autocomplete địa điểm hành chính qua service2 /locations/search
 *  - focus khi ô trống: gợi ý địa điểm xem gần đây (/locations/recent, cần đăng nhập)
 *  - nút GPS: /locations/resolve
 */
export default function LocationBar({ location, source, isDefault, onChange, onLocate, locating, onSetDefault, authenticated }) {
  const { t } = useTranslation('forecast');
  const [suggestions, setSuggestions] = useState([]);
  const [query, setQuery] = useState(location?.name || '');
  const recentRef = useRef([]);

  useEffect(() => {
    setQuery(location?.name || '');
  }, [location?.id, location?.name]);

  const complete = useCallback(async (e) => {
    const q = (e.query || '').trim();
    if (q.length < MIN_QUERY) {
      setSuggestions(recentRef.current);
      return;
    }
    try {
      const results = await forecastApi.searchLocations(q, { limit: 8 });
      setSuggestions(results.map(toOption));
    } catch {
      setSuggestions([]);
    }
  }, []);

  const loadRecent = useCallback(async () => {
    if (!authenticated || recentRef.current.length) return;
    try {
      const recent = await forecastApi.getRecent();
      recentRef.current = recent.map((r) => ({ ...toOption(r), recent: true }));
    } catch {
      recentRef.current = [];
    }
  }, [authenticated]);

  const handleInput = (e) => setQuery(typeof e.value === 'string' ? e.value : e.value?.name || '');

  const handleSelect = (e) => {
    if (e.value && typeof e.value === 'object') onChange(e.value, 'manual');
  };

  return (
    <div className="page-header align-items-center">
      <div className="row gap-10 flex-wrap">
        <h1 className="m-0">{location?.name || '-'}</h1>
        {source === 'gps' ? (
          <Pill tone="brand" icon="pi pi-map-marker">GPS</Pill>
        ) : source === 'default' ? (
          <Pill tone="neutral" plain>{t('location.default')}</Pill>
        ) : null}
        {isDefault && <Pill tone="success" icon="pi pi-star-fill">{t('location.default')}</Pill>}
      </div>

      <div className="row gap-10 flex-wrap">
        <AutoComplete
          value={query}
          suggestions={suggestions}
          completeMethod={complete}
          onChange={handleInput}
          onSelect={handleSelect}
          onFocus={loadRecent}
          field="name"
          delay={300}
          placeholder={t('location.searchPlaceholder')}
          className="w-20rem"
          inputClassName="w-full"
          aria-label={t('location.searchPlaceholder')}
          itemTemplate={(item) => (
            <div className="row gap-10 align-items-center">
              <i className={`pi ${item.level === 'PROVINCE' ? 'pi-map' : 'pi-map-marker'} faint`} />
              <span className="flex-1">{item.name}</span>
              {item.recent && <span className="faint text-11">{t('location.recent')}</span>}
            </div>
          )}
        />
        <Button
          icon={locating ? 'pi pi-spin pi-spinner' : 'pi pi-map-marker'}
          outlined
          onClick={onLocate}
          disabled={locating}
          tooltip={t('location.useCurrent')}
          tooltipOptions={{ position: 'bottom' }}
          aria-label={t('location.useCurrent')}
        />
        <Button
          label={isDefault ? t('location.isDefault') : t('location.setDefault')}
          icon={isDefault ? 'pi pi-check' : 'pi pi-star'}
          outlined={!isDefault}
          severity={isDefault ? 'success' : undefined}
          disabled={isDefault}
          onClick={onSetDefault}
        />
      </div>
    </div>
  );
}
