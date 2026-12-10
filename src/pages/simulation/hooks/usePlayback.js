import { useCallback, useEffect, useState } from 'react';
import { TIMELINE } from '@/pages/map/constants/mapConfig';

/**
 * Tua / phát thanh thời gian kết quả mô phỏng (như thanh thời gian trang Bản đồ): khi phát, chỉ sang giờ kế tiếp sau khi số
 * liệu giờ đang xem đã tải xong (ready) và đã dừng TIMELINE.PLAY_STEP_MS; hết giờ cuối thì quay lại giờ đầu.
 *
 * @param count    số giờ của thanh
 * @param initial  giờ mở sẵn (vượt số giờ thì lấy giờ cuối)
 * @returns { index, setIndex, playing, togglePlay }
 */
export function usePlayback(count, ready, initial = 0) {
  const [index, setIndexState] = useState(initial);
  const [playing, setPlaying] = useState(false);
  const safeIndex = count ? Math.min(index, count - 1) : 0;

  useEffect(() => {
    if (count < 2) setPlaying(false);
  }, [count]);

  useEffect(() => {
    if (!playing || !ready || count < 2) return undefined;
    const id = window.setTimeout(() => setIndexState((i) => (i + 1) % count), TIMELINE.PLAY_STEP_MS);
    return () => window.clearTimeout(id);
  }, [playing, ready, safeIndex, count]);

  const setIndex = useCallback((i) => setIndexState(Math.max(0, i)), []);
  const togglePlay = useCallback(() => setPlaying((p) => !p), []);
  return { index: safeIndex, setIndex, playing, togglePlay };
}
