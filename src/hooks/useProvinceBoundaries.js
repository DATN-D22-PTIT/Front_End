import { useCallback, useEffect, useMemo, useState } from 'react';
import { geoApi } from '@/services/geoApi';
import { toProvince } from '@/utils/province';

/**
 * Ranh giới 34 tỉnh/thành từ service1, dự phòng bằng file tĩnh nếu API lỗi.
 * geojson.features[].properties: code, name, unitType, areaKm2, population, headquarters, mergedFrom, region, centroid.
 * source: 'api' | 'static'.
 */
export function useProvinceBoundaries() {
  const [geojson, setGeojson] = useState(null);
  const [source, setSource] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    let active = true;
    setLoading(true);
    setError(null);
    geoApi
      .getProvinceBoundaries()
      .then((res) => {
        if (!active) return;
        setGeojson(res.geojson);
        setSource(res.source);
      })
      .catch((err) => active && setError(err))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  useEffect(load, [load]);

  const provinces = useMemo(
    () =>
      (geojson?.features || [])
        .map(toProvince)
        .sort((a, b) => a.name.localeCompare(b.name, 'vi')),
    [geojson],
  );

  return { geojson, provinces, source, loading, error, reload: load };
}
