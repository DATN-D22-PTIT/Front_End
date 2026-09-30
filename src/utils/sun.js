/**
 * Tính vị trí mặt trời (công thức gần đúng của NOAA / Astronomical Almanac, sai số < 1°),
 * đủ chính xác để đổi màu giao diện theo thời điểm trong ngày mà không cần gọi API.
 */

const RAD = Math.PI / 180;
const J2000_MS = Date.UTC(2000, 0, 1, 12);
const DAY_MS = 86400000;

export const DEFAULT_LOCATION = { lat: 21.0285, lon: 105.8542, name: 'Hà Nội' };

/** Độ cao mặt trời (độ) và hướng: morning = true khi mặt trời đang lên. */
export function sunPosition(date, lat, lon) {
  const d = (date.getTime() - J2000_MS) / DAY_MS;
  const g = (357.529 + 0.98560028 * d) * RAD; // mean anomaly
  const q = 280.459 + 0.98564736 * d; // mean longitude (độ)
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD; // ecliptic longitude
  const e = (23.439 - 0.00000036 * d) * RAD; // obliquity

  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / RAD;
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const gmst = (18.697374558 + 24.06570982441908 * d) % 24;
  let hourAngle = (gmst * 15 + lon - ra) % 360;
  if (hourAngle > 180) hourAngle -= 360;
  if (hourAngle < -180) hourAngle += 360;

  const latR = lat * RAD;
  const alt = Math.asin(
    Math.sin(latR) * Math.sin(dec) + Math.cos(latR) * Math.cos(dec) * Math.cos(hourAngle * RAD),
  );
  return { altitude: alt / RAD, morning: hourAngle < 0 };
}

/**
 * Pha bầu trời theo độ cao mặt trời:
 *  night   < -6°               ban đêm
 *  dawn    -6° .. 6°  (sáng)    bình minh, ửng vàng
 *  day     >= 6°               ban ngày
 *  sunset  -2° .. 6°  (chiều)   hoàng hôn, hồng cam
 *  dusk    -6° .. -2° (chiều)   chạng vạng, tím hồng
 */
export function skyPhase(date = new Date(), lat = DEFAULT_LOCATION.lat, lon = DEFAULT_LOCATION.lon) {
  const { altitude, morning } = sunPosition(date, lat, lon);
  if (altitude < -6) return 'night';
  if (altitude >= 6) return 'day';
  if (morning) return 'dawn';
  return altitude >= -2 ? 'sunset' : 'dusk';
}

/** Pha tối dùng theme tối khi ở chế độ tự động. */
export const DARK_PHASES = ['night', 'dusk'];

export const PHASE_INFO = {
  dawn: { label: 'Bình minh', icon: 'pi pi-sun' },
  day: { label: 'Ban ngày', icon: 'pi pi-sun' },
  sunset: { label: 'Hoàng hôn', icon: 'pi pi-sun' },
  dusk: { label: 'Chạng vạng', icon: 'pi pi-moon' },
  night: { label: 'Ban đêm', icon: 'pi pi-moon' },
};

/** Giờ mặt trời mọc / lặn trong ngày (tìm theo từng phút, mốc -0.833°). */
export function sunTimes(date = new Date(), lat = DEFAULT_LOCATION.lat, lon = DEFAULT_LOCATION.lon) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  let sunrise = null;
  let sunset = null;
  let prev = sunPosition(start, lat, lon).altitude;
  for (let m = 1; m <= 1440; m++) {
    const t = new Date(start.getTime() + m * 60000);
    const alt = sunPosition(t, lat, lon).altitude;
    if (prev < -0.833 && alt >= -0.833) sunrise = t;
    if (prev >= -0.833 && alt < -0.833) sunset = t;
    prev = alt;
  }
  return { sunrise, sunset };
}
