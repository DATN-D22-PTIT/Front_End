import { useMemo } from 'react';
import { mapApi } from '@/services/mapApi';
import { WEATHER_TIMES_REFRESH_MS } from '../constants/mapConfig';
import { timelineSteps } from '../utils/timeline';
import { usePolling } from './usePolling';

/**
 * Các giờ dự báo của thanh thời gian (GET /map/weather/times - hiện 24 giờ), tải lại mỗi WEATHER_TIMES_REFRESH_MS.
 * steps: [{ time, at }] (bước 0 = hiện tại, time = null); rỗng khi backend chưa có endpoint / lỗi -> trang ẩn thanh thời gian
 * và mọi lớp dùng số liệu hiện tại như trước.
 */
export function useWeatherTimes() {
  const state = usePolling((signal) => mapApi.getWeatherTimes({ signal }), [], { intervalMs: WEATHER_TIMES_REFRESH_MS });
  const steps = useMemo(() => timelineSteps(state.data), [state.data]);
  return { ...state, steps, issuedAt: state.data?.issuedAt || null };
}
