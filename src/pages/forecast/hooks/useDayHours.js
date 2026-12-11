import { useEffect, useState } from 'react';
import { forecastApi } from '@/services/forecastApi';
import { buildDayHours, toDateParam } from '@/utils/forecastAdapter';

/**
 * Dự báo từng giờ của một ngày (biểu đồ trong chi tiết ngày). Hôm nay chỉ có các giờ từ bây giờ tới hết ngày.
 *
 * @returns { status: 'none'|'loading'|'ready'|'error', hours }
 */
export function useDayHours(locationId, date) {
  const [state, setState] = useState({ status: 'none', hours: [] });
  const dateParam = date ? toDateParam(date) : null;

  useEffect(() => {
    if (!locationId || !dateParam) {
      setState({ status: 'none', hours: [] });
      return undefined;
    }
    let active = true;
    const controller = new AbortController();
    setState({ status: 'loading', hours: [] });
    forecastApi
      .getHourly(locationId, { date: dateParam, hours: 24 }, { signal: controller.signal })
      .then((raw) => {
        if (active) setState({ status: 'ready', hours: buildDayHours(raw, dateParam) });
      })
      .catch((error) => {
        if (active && error?.code !== 'ERR_CANCELED') setState({ status: 'error', hours: [] });
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [locationId, dateParam]);

  return state;
}
