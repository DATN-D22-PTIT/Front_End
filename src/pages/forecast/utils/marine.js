import { toDate } from '@/utils/weatherCode';

/**
 * Chuẩn hóa response GET /map/marine/nearest (service1): { point, hourly, daily }; tỉnh không giáp biển -> null.
 * Đơn vị giữ như API: sóng m, chu kỳ s, nhiệt độ nước °C, dòng chảy m/s, mực nước m (so với mực biển trung bình).
 * Hướng sóng / sóng lừng là hướng sóng tới TỪ đó (như gió); hướng dòng chảy là hướng nước chảy TỚI.
 */

const num = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));

const toHour = (h) => ({
  time: toDate(h.time),
  waveHeight: num(h.waveHeight),
  waveDirection: num(h.waveDirection),
  wavePeriod: num(h.wavePeriod),
  windWaveHeight: num(h.windWaveHeight),
  swellWaveHeight: num(h.swellWaveHeight),
  swellWaveDirection: num(h.swellWaveDirection),
  swellWavePeriod: num(h.swellWavePeriod),
  seaSurfaceTemperature: num(h.seaSurfaceTemperature),
  currentVelocity: num(h.currentVelocity),
  currentDirection: num(h.currentDirection),
  seaLevel: num(h.seaLevel),
  seaState: h.seaState ?? null,
  warning: h.warning ?? null,
});

const toDay = (d) => {
  const [y, m, day] = String(d.date).split('-').map(Number);
  return {
    date: new Date(y, m - 1, day),
    waveHeightMax: num(d.waveHeightMax),
    waveDirectionDominant: num(d.waveDirectionDominant),
    wavePeriodMax: num(d.wavePeriodMax),
  };
};

const HOUR_MS = 3600000;

/**
 * @returns { point, hourly[], daily[], current, upcoming[] } - current: giờ gần thời điểm hiện tại nhất; upcoming: các giờ
 *          từ giờ hiện tại trở đi
 */
export function buildMarine(raw, now = new Date()) {
  if (!raw?.point) return null;
  const hourly = (raw.hourly ?? [])
    .map(toHour)
    .filter((h) => h.time)
    .sort((a, b) => a.time - b.time);
  const daily = (raw.daily ?? []).filter((d) => d.date).map(toDay);
  // Giờ hiện tại = giờ cuối cùng đã bắt đầu (time <= now), không có thì giờ đầu tiên.
  let currentIndex = 0;
  hourly.forEach((h, i) => {
    if (h.time.getTime() <= now.getTime()) currentIndex = i;
  });
  const current = hourly[currentIndex] ?? null;
  const stale = current ? now.getTime() - current.time.getTime() > 3 * HOUR_MS : false;
  return { point: raw.point, hourly, daily, current, stale, upcoming: hourly.slice(currentIndex) };
}

/** Giờ có sóng cao nhất trong danh sách giờ (null nếu không có số liệu). */
export function peakWave(hours) {
  return (hours ?? []).reduce((best, h) => (h.waveHeight != null && (!best || h.waveHeight > best.waveHeight) ? h : best), null);
}

/** Cảnh báo nặng nhất (DANGER > WARNING) trong danh sách giờ, kèm giờ đầu tiên đạt mức đó; null nếu không có. */
export function worstWarning(hours) {
  const rank = { WARNING: 1, DANGER: 2 };
  return (hours ?? []).reduce((best, h) => {
    const r = rank[h.warning] ?? 0;
    return r > (best ? rank[best.warning] : 0) ? h : best;
  }, null);
}
