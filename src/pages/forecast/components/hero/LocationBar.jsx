import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import Pill from '@/components/ui/Pill';
import { forecastApi } from '@/services/forecastApi';
import { LOCATION_SEARCH } from '@/constants/location';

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
 *  - focus khi ô trống: gợi ý địa điểm xem gần đây (/locations/recent, cần đăng nhập; khách không có gợi ý)
 *  - chọn kết quả tìm kiếm: gửi kèm từ khóa đã gõ để lưu lịch sử tìm kiếm
 *  - nút GPS: /locations/resolve
 */
export default function LocationBar({ location, source, isDefault, canSetDefault = true, onChange, onLocate, locating, onSetDefault, authenticated }) {
  const { t } = useTranslation('forecast');
  const [suggestions, setSuggestions] = useState([]);
  const [query, setQuery] = useState(location?.name || '');
  const [open, setOpen] = useState(false);
  const recentRef = useRef([]);
  // Từ khóa của lần tìm gần nhất: gửi kèm khi chọn kết quả tìm kiếm để lưu lịch sử tìm kiếm (UC2.2).
  const searchedRef = useRef('');

  useEffect(() => {
    setQuery(location?.name || '');
  }, [location?.id, location?.name]);

  const complete = useCallback(async (value) => {
    const q = (value || '').trim();
    if (q.length < LOCATION_SEARCH.MIN_QUERY) {
      // Ô trống / quá ngắn: gợi ý địa điểm xem gần đây (đã đăng nhập), khách không có gợi ý.
      setSuggestions(recentRef.current);
      return;
    }
    searchedRef.current = q.slice(0, LOCATION_SEARCH.MAX_QUERY);
    try {
      const results = await forecastApi.searchLocations(q, { limit: 8 });
      setSuggestions(results.map(toOption));
    } catch {
      setSuggestions([]);
    }
  }, []);

  const loadRecent = useCallback(async () => {
    if (!authenticated) return;
    try {
      const recent = await forecastApi.getRecent();
      recentRef.current = recent.map((r) => ({ ...toOption(r), recent: true }));
    } catch {
      recentRef.current = [];
    }
  }, [authenticated]);

  useEffect(() => {
    if (!authenticated) recentRef.current = [];
  }, [authenticated]);

  const handleInput = (e) => {
    const value = e.target.value;
    setQuery(value);
    setOpen(true);
    complete(value);
  };

  const handleSelect = (item) => {
    const { recent, ...picked } = item;
    onChange(picked, 'manual', recent ? undefined : searchedRef.current);
    setQuery(picked.name || '');
    setOpen(false);
  };

  return (
    <div className="forecast-location page-header align-items-center">
      <div className="forecast-location__title row gap-10 flex-wrap">
        <h1 className="m-0">{location?.name || '-'}</h1>
        {source === 'gps' ? (
          <Pill tone="brand" icon="pi pi-map-marker">GPS</Pill>
        ) : source === 'default' ? (
          <Pill tone="neutral" plain>{t('location.default')}</Pill>
        ) : null}
        {isDefault && <Pill tone="success" icon="pi pi-star-fill">{t('location.default')}</Pill>}
      </div>

      <div className="forecast-location__search row gap-10 flex-wrap">
        <div className={`forecast-search ${open ? 'is-open' : ''}`}>
          <i className="pi pi-search forecast-search__icon" />
          <input
            value={query}
            onChange={handleInput}
            onFocus={async () => {
              setOpen(true);
              // Tải danh sách gần đây trước rồi mới gợi ý, để lần focus đầu đã có mục gần đây.
              await loadRecent();
              complete(query);
            }}
            onBlur={() => setTimeout(() => setOpen(false), 180)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setOpen(false);
              if (e.key === 'Enter' && suggestions[0]) handleSelect(suggestions[0]);
            }}
            placeholder={t('location.searchPlaceholder')}
            aria-label={t('location.searchPlaceholder')}
          />
          {query && (
            <button
              type="button"
              className="forecast-search__clear"
              title={t('common:actions.clear')}
              onMouseDown={(e) => {
                e.preventDefault();
                setQuery('');
                setOpen(false);
              }}
            >
              <i className="pi pi-times" />
            </button>
          )}
          {open && suggestions.length > 0 && (
            <div className="forecast-search__menu">
              <div className="forecast-search__menu-head">
                <span>{query.trim().length >= LOCATION_SEARCH.MIN_QUERY ? t('location.results') : t('location.recentTitle')}</span>
                <span>{t('history.count', { count: suggestions.length })}</span>
              </div>
              {suggestions.map((item) => (
                <button type="button" key={`${item.id}-${item.name}`} className="forecast-search__item" onMouseDown={() => handleSelect(item)}>
                  <span className="forecast-search__pin"><i className="pi pi-map-marker" /></span>
                  <span className="forecast-search__text">
                    <b>{item.name}</b>
                    <small>{item.recent ? t('location.recent') : t(`map:search.groups.${item.level}`, { defaultValue: t('location.area') })}</small>
                  </span>
                  <span className="forecast-search__temp" />
                </button>
              ))}
            </div>
          )}
        </div>
        <Button
          className="forecast-location__gps"
          icon={locating ? 'pi pi-spin pi-spinner' : 'pi pi-map-marker'}
          outlined
          onClick={onLocate}
          disabled={locating}
          tooltip={t('location.useCurrent')}
          tooltipOptions={{ position: 'bottom' }}
          aria-label={t('location.useCurrent')}
        />
      </div>

      <div className="forecast-location__actions row gap-10 flex-wrap">
        <Button
          className="forecast-location__default"
          label={isDefault ? t('location.isDefault') : t('location.setDefault')}
          icon={isDefault ? 'pi pi-check' : 'pi pi-star'}
          outlined={!isDefault}
          severity={isDefault ? 'success' : undefined}
          disabled={isDefault || !canSetDefault}
          onClick={onSetDefault}
        />
      </div>
    </div>
  );
}
