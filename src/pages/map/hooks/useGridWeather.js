import { useEffect, useState } from 'react';
import { mapApi } from '@/services/mapApi';
import { FORECAST_CACHE, MAP_GRID_REFRESH_MS } from '../constants/mapConfig';
import { createRequestCache } from '../utils/requestCache';
import { usePolling } from './usePolling';

// Lưới của các giờ dự báo (thanh thời gian): phát lại không tải lại từng giờ.
const forecastCache = createRequestCache(FORECAST_CACHE);

/**
 * Giá trị của lớp đang chọn tại các điểm lưới thời tiết (bản đồ nhiệt UC1.5), tải lại mỗi MAP_GRID_REFRESH_MS.
 * grid: dữ liệu GET /map/weather/grid ({ layer, unit, observedAt, time, stale, points }). Đổi lớp / giờ thì giữ dữ liệu cũ
 * tới khi dữ liệu mới về (ảnh nhiệt không nhấp nháy); lỗi mà chưa có dữ liệu của lớp đang chọn thì null (trang tô màu theo
 * tỉnh). time: giờ dự báo ISO của thanh thời gian (null = hiện tại). enabled = false (đã tắt bản đồ nhiệt): không gọi API.
 */
export function useGridWeather(layerKey, enabled = true, time = null) {
  const state = usePolling(
    (signal) =>
      time
        ? forecastCache.fetch(`${layerKey}|${time}`, (s) => mapApi.getGridWeather({ layer: layerKey, time, signal: s }), signal)
        : mapApi.getGridWeather({ layer: layerKey, signal }),
    [layerKey, time],
    { intervalMs: MAP_GRID_REFRESH_MS, enabled },
  );
  const [grid, setGrid] = useState(null);

  useEffect(() => {
    if (state.data?.layer === layerKey) setGrid(state.data);
    else if (state.error && !state.loading) setGrid(null);
  }, [state.data, state.error, state.loading, layerKey]);

  return { ...state, grid };
}
