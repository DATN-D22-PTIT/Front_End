import { useEffect, useState } from 'react';
import { forecastApi } from '@/services/forecastApi';
import { buildWeather } from '@/utils/forecastAdapter';
import { FORECAST_RETRY } from '../constants/layout';

/** Lỗi tạm thời (không tới được máy chủ hoặc 5xx): tải lại có thể hết; 4xx thì không. */
const isTransient = (error) => !error?.response || error.response.status >= 500;
/** Backend trả rỗng kèm NO_DATA khi nguồn dự báo mất kết nối và vùng chưa có số liệu cũ. */
const isEmpty = (weather) => weather.current == null || weather.warnings.includes('NO_DATA');

/**
 * Tải dự báo giờ + ngày + đối chiếu cho một locationId và gộp thành `weather`.
 * reloadKey đổi -> tải lại (dùng cho nút thử lại). Lỗi tạm thời / chưa có số liệu -> tự tải lại ngầm theo FORECAST_RETRY.
 */
export function useForecast(locationId, reloadKey = 0) {
  const [state, setState] = useState({ status: 'idle', weather: null, error: null });

  useEffect(() => {
    if (!locationId) {
      setState({ status: 'idle', weather: null, error: null });
      return undefined;
    }
    let active = true;
    let timer = null;
    let retries = 0;
    const controller = new AbortController();
    setState({ status: 'loading', weather: null, error: null });

    const retryLater = () => {
      if (retries >= FORECAST_RETRY.MAX) return;
      retries += 1;
      timer = setTimeout(load, FORECAST_RETRY.DELAY_MS);
    };

    function load() {
      Promise.all([
        forecastApi.getHourly(locationId, { hours: 24 }, { signal: controller.signal }),
        forecastApi.getDaily(locationId, 10, { signal: controller.signal }),
        forecastApi.getCompare(locationId, { signal: controller.signal }),
      ])
        .then(([hourly, daily, compare]) => {
          if (!active) return;
          const weather = buildWeather(hourly, daily, compare);
          setState({ status: 'ready', weather, error: null });
          if (isEmpty(weather)) retryLater();
        })
        .catch((error) => {
          if (!active || error?.code === 'ERR_CANCELED') return;
          setState({ status: 'error', weather: null, error });
          if (isTransient(error)) retryLater();
        });
    }
    load();

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [locationId, reloadKey]);

  return state;
}
