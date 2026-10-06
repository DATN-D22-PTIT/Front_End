import { useEffect, useState } from 'react';
import { mapApi } from '@/services/mapApi';
import { MAP_GRID_REFRESH_MS } from '../constants/mapConfig';
import { usePolling } from './usePolling';

/**
 * Giá trị mới nhất của lớp đang chọn tại các điểm lưới thời tiết (bản đồ nhiệt UC1.5), tải lại mỗi MAP_GRID_REFRESH_MS.
 * grid: dữ liệu GET /map/weather/grid ({ layer, unit, observedAt, stale, points }). Đổi lớp thì giữ dữ liệu lớp cũ tới khi
 * lớp mới về (ảnh nhiệt không nhấp nháy); lỗi mà chưa có dữ liệu của lớp đang chọn thì null (trang tô màu theo tỉnh).
 * enabled = false (đã tắt bản đồ nhiệt): không gọi API.
 */
export function useGridWeather(layerKey, enabled = true) {
  const state = usePolling((signal) => mapApi.getGridWeather({ layer: layerKey, signal }), [layerKey], {
    intervalMs: MAP_GRID_REFRESH_MS,
    enabled,
  });
  const [grid, setGrid] = useState(null);

  useEffect(() => {
    if (state.data?.layer === layerKey) setGrid(state.data);
    else if (state.error && !state.loading) setGrid(null);
  }, [state.data, state.error, state.loading, layerKey]);

  return { ...state, grid };
}
