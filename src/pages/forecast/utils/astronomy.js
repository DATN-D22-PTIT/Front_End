import { sunPosition } from '@/utils/sun';
import {
  GOLDEN_HOUR,
  MOON_PHASES,
  NEW_MOON_EPOCH_MS,
  SUN_SCAN_STEP_MIN,
  SUNRISE_ALTITUDE,
  SYNODIC_MONTH_DAYS,
} from '../constants/sunMoon';

/**
 * Tính toán thiên văn cho thẻ "Mặt trời & Mặt trăng" (hàm thuần). Ngày tính theo giờ máy (00:00-24:00), như các mốc
 * giờ khác của trang.
 */

const MINUTE_MS = 60000;
const DAY_MS = 86400000;

/**
 * Các mốc mặt trời trong ngày `date` tại (lat, lon): mọc, lặn, độ dài ngày (giây), giờ vàng buổi sáng / chiều
 * ({ start, end } - Date hoặc null nếu không cắt ngưỡng). null nếu thiếu tọa độ.
 */
export function sunDay(date, lat, lon) {
  if (lat == null || lon == null || !date) return null;
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const step = SUN_SCAN_STEP_MIN * MINUTE_MS;
  const samples = [];
  for (let t = start.getTime(); t <= start.getTime() + DAY_MS; t += step) {
    samples.push([t, sunPosition(new Date(t), lat, lon).altitude]);
  }
  // Lần đầu độ cao đi qua `alt` theo chiều lên (rising) / xuống, nội suy tuyến tính trong bước dò.
  const cross = (alt, rising) => {
    for (let k = 1; k < samples.length; k++) {
      const [t0, a0] = samples[k - 1];
      const [t1, a1] = samples[k];
      if (rising ? a0 < alt && a1 >= alt : a0 >= alt && a1 < alt) {
        return new Date(t0 + ((alt - a0) / (a1 - a0)) * (t1 - t0));
      }
    }
    return null;
  };
  const sunrise = cross(SUNRISE_ALTITUDE, true);
  const sunset = cross(SUNRISE_ALTITUDE, false);
  return {
    sunrise,
    sunset,
    daylightSec: sunrise && sunset ? (sunset - sunrise) / 1000 : null,
    goldenMorning: { start: cross(GOLDEN_HOUR.minAltitude, true), end: cross(GOLDEN_HOUR.maxAltitude, true) },
    goldenEvening: { start: cross(GOLDEN_HOUR.maxAltitude, false), end: cross(GOLDEN_HOUR.minAltitude, false) },
  };
}

/** Độ cao mặt trời hiện tại (độ, làm tròn); null nếu thiếu tọa độ. */
export const sunAltitudeNow = (now, lat, lon) => (lat == null || lon == null ? null : Math.round(sunPosition(now, lat, lon).altitude));

/**
 * Vị trí 0..1 của thời điểm `now` trên cung mặt trời từ lúc mọc (0) tới lúc lặn (1); ngoài khoảng (đêm) -> giá trị
 * < 0 hoặc > 1; thiếu mốc -> null.
 */
export function sunArcFraction(now, sunrise, sunset) {
  if (!sunrise || !sunset || sunset <= sunrise) return null;
  return (now - sunrise) / (sunset - sunrise);
}

/** Khóa pha trăng (NEW..WANING_CRESCENT) của pha 0..1. */
export const moonKeyOf = (phase) => MOON_PHASES[Math.round(phase * MOON_PHASES.length) % MOON_PHASES.length];

/** Phần trăm đĩa trăng được chiếu sáng theo pha 0..1. */
export const moonIlluminationOf = (phase) => ((1 - Math.cos(2 * Math.PI * phase)) / 2) * 100;

/**
 * Pha trăng trung bình tại thời điểm `date` (sai số dưới 1 ngày) - chỉ dùng khi service2 chưa trả `moon`:
 * { phase 0..1, illumination %, key }.
 */
export function moonPhaseAt(date) {
  const days = (date.getTime() - NEW_MOON_EPOCH_MS) / DAY_MS;
  const phase = (((days / SYNODIC_MONTH_DAYS) % 1) + 1) % 1;
  return { phase, illumination: moonIlluminationOf(phase), key: moonKeyOf(phase) };
}

/**
 * Thời điểm kế tiếp (từ đầu ngày `now`) trăng đạt pha `target` (0,5 trăng tròn, 1 trăng mới), nội suy giữa các điểm
 * pha theo ngày `points` [{ time: Date, phase }] (xếp tăng dần); vượt quá chuỗi thì ngoại suy theo tháng giao hội.
 */
export function nextMoonPhase(points, target, now = new Date()) {
  const list = (points ?? []).filter((p) => p.time && p.phase != null).map((p) => ({ t: p.time.getTime(), p: Number(p.phase) }));
  if (!list.length) return null;
  const perDay = 1 / SYNODIC_MONTH_DAYS;
  // Điểm ảo hôm trước để bắt được pha đạt ngay trong buổi sáng của ngày đầu.
  const unwrapped = [{ t: list[0].t - DAY_MS, p: list[0].p - perDay }];
  list.forEach(({ t, p }) => {
    let v = p;
    while (v < unwrapped[unwrapped.length - 1].p - 1e-9) v += 1;
    unwrapped.push({ t, p: v });
  });
  const dayStart = new Date(now);
  dayStart.setHours(0, 0, 0, 0);
  // Giá trị pha (đã cộng số vòng) tương ứng `target` đầu tiên lớn hơn p.
  const nextTarget = (p) => target + Math.floor(p - target + 1e-9) + 1;
  for (let k = 1; k < unwrapped.length; k++) {
    const a = unwrapped[k - 1];
    const b = unwrapped[k];
    const v = nextTarget(a.p);
    if (v <= b.p && b.p > a.p) {
      const t = a.t + ((v - a.p) / (b.p - a.p)) * (b.t - a.t);
      if (t >= dayStart.getTime()) return new Date(t);
    }
  }
  const last = unwrapped[unwrapped.length - 1];
  return new Date(last.t + (nextTarget(last.p) - last.p) * SYNODIC_MONTH_DAYS * DAY_MS);
}

/** Số ngày lịch từ hôm nay tới `date` (0 = hôm nay). */
export function daysFromToday(date, now = new Date()) {
  const a = new Date(now);
  a.setHours(0, 0, 0, 0);
  const b = new Date(date);
  b.setHours(0, 0, 0, 0);
  return Math.round((b - a) / DAY_MS);
}
