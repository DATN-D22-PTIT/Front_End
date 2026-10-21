import { useCallback, useEffect, useState } from 'react';
import { forecastApi } from '@/services/forecastApi';
import { buildWeather } from '@/utils/forecastAdapter';
import { HISTORY_CARD_COUNT } from '../constants/layout';

/**
 * Khu vực đã tìm kiếm (UC2.2): GET /locations/recent (cần đăng nhập, mới nhất trước) + thời tiết hiện tại và cao / thấp hôm nay
 * của từng nơi (service2 /forecast/hourly 1 giờ + /forecast/daily). Khách: không gọi API, items rỗng.
 * reloadKey đổi -> tải lại (sau khi chọn địa điểm mới).
 */
export function useSearchHistory(authenticated, reloadKey = 0) {
  const [state, setState] = useState({ status: 'idle', items: [] });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!authenticated) {
      setState({ status: 'guest', items: [] });
      return undefined;
    }
    let active = true;
    const controller = new AbortController();
    const { signal } = controller;
    setState((prev) => ({ ...prev, status: 'loading' }));

    forecastApi
      .getRecent({ signal })
      .then((recent) => Promise.all((recent || []).slice(0, HISTORY_CARD_COUNT).map(async (r) => {
        const [hourly, daily] = await Promise.allSettled([
          forecastApi.getHourly(r.locationId, { hours: 1 }, { signal }),
          forecastApi.getDaily(r.locationId, 7, { signal }),
        ]);
        const weather = buildWeather(
          hourly.status === 'fulfilled' ? hourly.value : null,
          daily.status === 'fulfilled' ? daily.value : null,
          null,
        );
        const today = weather.daily[0];
        return {
          id: r.locationId,
          name: r.name || r.fullName,
          fullName: r.fullName,
          level: r.level,
          parentId: r.parentId ?? null,
          lat: r.lat,
          lon: r.lon,
          temp: weather.current?.temp ?? null,
          condition: weather.current?.condition ?? today?.condition ?? null,
          max: today?.max ?? null,
          min: today?.min ?? null,
        };
      })))
      .then((items) => {
        if (active) setState({ status: 'ready', items });
      })
      .catch((error) => {
        if (active && error?.code !== 'ERR_CANCELED') setState({ status: 'error', items: [] });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [authenticated, reloadKey, version]);

  /** Xóa toàn bộ lịch sử (DELETE /locations/recent/{id} từng mục) rồi tải lại. */
  const clear = useCallback(async () => {
    const recent = await forecastApi.getRecent();
    await Promise.allSettled((recent || []).map((r) => forecastApi.deleteRecent(r.locationId)));
    setVersion((v) => v + 1);
  }, []);

  return { ...state, clear };
}
