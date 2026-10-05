import { useEffect, useState } from 'react';
import { forecastApi } from '@/services/forecastApi';
import { buildWeather } from '@/utils/forecastAdapter';

/**
 * Tải dự báo giờ + ngày + đối chiếu cho một locationId và gộp thành `weather`.
 * reloadKey đổi -> tải lại (dùng cho nút thử lại).
 */
export function useForecast(locationId, reloadKey = 0) {
  const [state, setState] = useState({ status: 'idle', weather: null, error: null });

  useEffect(() => {
    if (!locationId) {
      setState({ status: 'idle', weather: null, error: null });
      return undefined;
    }
    let active = true;
    const controller = new AbortController();
    setState({ status: 'loading', weather: null, error: null });

    Promise.all([
      forecastApi.getHourly(locationId, { hours: 24 }, { signal: controller.signal }),
      forecastApi.getDaily(locationId, 10, { signal: controller.signal }),
      forecastApi.getCompare(locationId, { signal: controller.signal }),
    ])
      .then(([hourly, daily, compare]) => {
        if (active) setState({ status: 'ready', weather: buildWeather(hourly, daily, compare), error: null });
      })
      .catch((error) => {
        if (active && error?.code !== 'ERR_CANCELED') setState({ status: 'error', weather: null, error });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [locationId, reloadKey]);

  return state;
}
