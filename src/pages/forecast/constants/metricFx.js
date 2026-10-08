/**
 * Thông số hiển thị của hiệu ứng nền các ô chỉ số ở thẻ thời tiết hiện tại (MetricFx).
 * Cặp [a, b] = giá trị ở cường độ yếu nhất và mạnh nhất, nội suy theo cường độ 0..1 của số liệu.
 * Thời gian tính bằng giây, kích thước bằng px.
 */

/** Gió (km/h): dưới calmKmh là lặng gió; từ maxKmh (khoảng cấp 7-8) hiệu ứng mạnh nhất. */
export const WIND_FX = {
  calmKmh: 2,
  maxKmh: 60,
  calmStreaks: 2,
  streaks: [4, 16],
  durationSec: [3.2, 0.6],
  travelPx: [40, 150],
  lengthPx: [16, 56],
  opacity: [0.35, 0.85],
};

/** Hạt mưa theo mức RAIN_LEVELS / RAIN_POSSIBLE: số hạt, thời gian rơi hết ô, độ dài hạt, số vệt nước bắn. */
export const RAIN_FX = {
  POSSIBLE: { drops: 8, fallSec: 1.4, lengthPx: 8, opacity: 0.5, splashes: 0 },
  LIGHT: { drops: 18, fallSec: 1.1, lengthPx: 10, opacity: 0.75, splashes: 0 },
  MODERATE: { drops: 28, fallSec: 0.8, lengthPx: 13, opacity: 0.8, splashes: 3 },
  HEAVY: { drops: 40, fallSec: 0.55, lengthPx: 17, opacity: 0.85, splashes: 5 },
  VIOLENT: { drops: 50, fallSec: 0.4, lengthPx: 22, opacity: 0.8, splashes: 8 },
};

/** Hạt mưa nghiêng theo thành phần gió Đông - Tây: độ nghiêng trên mỗi km/h, tối đa maxDeg. */
export const RAIN_SLANT = { degPerKmh: 0.7, maxDeg: 28 };

/** Mây trôi phía sau hạt mưa, độ đậm theo lượng mây (%). */
export const CLOUD_FX = { puffs: 3, opacity: [0.05, 0.22], driftSec: 18 };

/**
 * Khí áp: áp giảm -> xoáy quay ngược chiều kim đồng hồ (như vùng áp thấp ở Bắc bán cầu) và các vòng thu vào tâm;
 * áp tăng -> các vòng lan ra; ổn định -> vòng lan chậm, mờ. Cường độ theo độ lớn chênh lệch áp suất.
 */
export const PRESSURE_FX = { rings: 3, ringSec: [6, 2.8], steadyRingSec: 8, spinSec: [9, 2.5], spiralArms: 2, spiralTurns: 1.4 };

/**
 * Tầm nhìn (km): từ clearKm trở lên trong hẳn, tới fogKm là mù đặc. Ba lớp núi xa - giữa - gần mờ dần khi tầm nhìn
 * giảm (fullKm: còn rõ hẳn, goneKm: khuất hẳn); dải sương trôi đậm dần.
 */
export const VISIBILITY_FX = {
  clearKm: 10,
  fogKm: 0.2,
  layers: [
    { fullKm: 10, goneKm: 3 },
    { fullKm: 4, goneKm: 0.8 },
    { fullKm: 1, goneKm: 0.15 },
  ],
  bands: 4,
  bandSec: [18, 10],
  fogOpacity: [0.08, 0.7],
};

/** Dáng núi cho hiệu ứng tầm nhìn (viewBox 0 0 200 60, giãn theo ô): lớp xa, giữa, gần. */
export const VISIBILITY_RIDGES = [
  'M0 60V30L18 24L34 28L52 18L70 26L88 20L108 27L126 16L146 25L164 19L182 26L200 22V60Z',
  'M0 60V40L20 34L40 38L62 30L84 37L104 32L128 39L150 31L172 37L200 33V60Z',
  'M0 60V50Q25 42 50 47T100 46T150 48T200 45V60Z',
];

/** Độ ẩm: mực nước = độ ẩm %, số bọt khí và tốc độ sóng tăng theo độ ẩm. */
export const HUMIDITY_FX = { bubbles: [1, 8], waveSec: [6, 3] };

/** Mặt sóng (viewBox 0 0 200 10, 8 nhịp đều nhau nên dịch -50% vẫn liền mạch). */
export const WAVE_PATH = 'M0 5Q12.5 0 25 5T50 5T75 5T100 5T125 5T150 5T175 5T200 5V10H0Z';

/**
 * UV: số tia, độ dài tia, tốc độ quay và độ sáng quầng tăng theo chỉ số UV (đạt tối đa ở maxUv). Ban đêm (UV dưới
 * nightMaxUv) hiện trăng và sao.
 */
export const UV_FX = {
  maxUv: 11,
  nightMaxUv: 0.5,
  rays: [6, 14],
  rayLength: [8, 22],
  spinSec: [30, 8],
  glow: [0.25, 0.75],
  nightStars: 6,
};
