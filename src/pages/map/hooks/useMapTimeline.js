import { useCallback, useEffect, useState } from 'react';
import { TIMELINE } from '../constants/mapConfig';

/**
 * Trạng thái thanh thời gian (số giờ theo danh sách backend trả): giờ đang xem (null = "Hiện tại") và phát / dừng.
 * Khi phát, chỉ chuyển sang giờ kế tiếp sau khi số liệu giờ đang xem đã tải xong (ready) và đã dừng TIMELINE.PLAY_STEP_MS;
 * hết giờ cuối thì quay về "Hiện tại" và phát tiếp. Giờ đang xem đã trôi qua (danh sách giờ được cập nhật) thì về
 * "Hiện tại"; mất danh sách giờ (lỗi / backend chưa hỗ trợ) thì dừng và về "Hiện tại".
 *
 * @param steps  bước của thanh thời gian (useWeatherTimes().steps)
 * @param ready  số liệu của giờ đang xem đã tải xong
 * @returns { time, index, setIndex, playing, togglePlay, reset }
 */
export function useMapTimeline(steps, ready) {
  const [selected, setSelected] = useState(null);
  const [playing, setPlaying] = useState(false);

  const found = selected ? steps.findIndex((s) => s.time === selected) : 0;
  const index = Math.max(found, 0);
  const time = found > 0 ? selected : null;

  useEffect(() => {
    if (selected && found < 0) setSelected(null);
  }, [selected, found]);

  useEffect(() => {
    if (steps.length < 2) setPlaying(false);
  }, [steps.length]);

  useEffect(() => {
    if (!playing || !ready || steps.length < 2) return undefined;
    const id = window.setTimeout(() => setSelected(steps[(index + 1) % steps.length].time), TIMELINE.PLAY_STEP_MS);
    return () => window.clearTimeout(id);
  }, [playing, ready, index, steps]);

  const setIndex = useCallback((i) => setSelected(steps[i]?.time ?? null), [steps]);
  const togglePlay = useCallback(() => setPlaying((p) => !p), []);
  const reset = useCallback(() => {
    setPlaying(false);
    setSelected(null);
  }, []);

  return { time, index, setIndex, playing, togglePlay, reset };
}
