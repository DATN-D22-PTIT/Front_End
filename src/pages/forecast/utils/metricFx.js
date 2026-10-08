import { windArrowAngle } from '@/utils/meteo';
import {
  CLOUD_FX,
  HUMIDITY_FX,
  PRESSURE_FX,
  RAIN_FX,
  RAIN_SLANT,
  UV_FX,
  VISIBILITY_FX,
  WIND_FX,
} from '../constants/metricFx';
import { PRESSURE_TREND } from '../constants/levels';

/**
 * Tính thông số hiệu ứng nền các ô chỉ số (MetricFx) từ số liệu thời tiết. Hàm thuần: cùng số liệu luôn ra cùng
 * vị trí hạt (dùng nhiễu giả ngẫu nhiên theo chỉ số), để render lại không làm hạt nhảy chỗ.
 * Vị trí trả về theo % của ô, thời gian theo giây, kích thước theo px.
 */

const isNum = (v) => v != null && v !== '' && Number.isFinite(Number(v));
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const clamp01 = (v) => clamp(v, 0, 1);
const lerp = ([from, to], t) => from + (to - from) * t;
const round2 = (v) => Math.round(v * 100) / 100;

/** Số giả ngẫu nhiên 0..1 ổn định theo (chỉ số, muối). */
const noise = (i, salt) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

const times = (count, fn) => Array.from({ length: Math.max(0, Math.round(count)) }, (_, i) => fn(i));

/**
 * Gió: các vệt bay theo hướng gió thổi tới (angle: góc xoay CSS, 0 = sang phải / hướng Đông).
 * null nếu thiếu tốc độ gió.
 */
export function windFx(speedKmh, degrees) {
  if (!isNum(speedKmh)) return null;
  const speed = Number(speedKmh);
  const t = clamp01((speed - WIND_FX.calmKmh) / (WIND_FX.maxKmh - WIND_FX.calmKmh));
  const duration = lerp(WIND_FX.durationSec, t);
  const length = lerp(WIND_FX.lengthPx, t);
  const opacity = lerp(WIND_FX.opacity, t);
  return {
    angle: (windArrowAngle(degrees) ?? 90) - 90,
    travel: round2(lerp(WIND_FX.travelPx, t)),
    streaks: times(speed < WIND_FX.calmKmh ? WIND_FX.calmStreaks : lerp(WIND_FX.streaks, t), (i) => ({
      x: round2(-5 + noise(i, 1) * 110),
      y: round2(8 + noise(i, 2) * 84),
      length: round2(length * (0.6 + noise(i, 3) * 0.8)),
      duration: round2(duration * (0.8 + noise(i, 4) * 0.4)),
      delay: round2(-noise(i, 5) * duration),
      opacity: round2(opacity * (0.6 + noise(i, 6) * 0.4)),
    })),
  };
}

/**
 * Mưa theo mức cường độ (rainLevelOf): hạt mưa nghiêng theo gió, nước bắn khi mưa vừa trở lên, mây trôi phía sau
 * đậm theo lượng mây. null nếu chưa có mức mưa.
 */
export function rainFx(level, cloudCover, windSpeed, windDegrees) {
  if (!level) return null;
  const drop = RAIN_FX[level.key];
  const flow = windArrowAngle(windDegrees);
  // Thành phần gió thổi về phía Đông (km/h): dương -> hạt nghiêng sang phải khi rơi (góc xoay CSS âm).
  const east = isNum(windSpeed) && flow != null ? Number(windSpeed) * Math.sin((flow * Math.PI) / 180) : 0;
  const cloud = isNum(cloudCover) ? clamp01(Number(cloudCover) / 100) : 0.5;
  return {
    slant: round2(-clamp(east * RAIN_SLANT.degPerKmh, -RAIN_SLANT.maxDeg, RAIN_SLANT.maxDeg)),
    clouds: times(CLOUD_FX.puffs, (i) => ({
      x: round2(-30 + noise(i, 1) * 120),
      y: round2(noise(i, 2) * 45),
      width: round2(50 + noise(i, 3) * 40),
      duration: round2(CLOUD_FX.driftSec * (0.8 + noise(i, 4) * 0.5)),
      delay: round2(-noise(i, 5) * CLOUD_FX.driftSec),
      opacity: round2(lerp(CLOUD_FX.opacity, cloud)),
    })),
    drops: drop
      ? times(drop.drops, (i) => ({
          x: round2(-15 + noise(i, 6) * 130),
          offset: round2(-noise(i, 7) * 100),
          length: round2(drop.lengthPx * (0.7 + noise(i, 8) * 0.6)),
          duration: round2(drop.fallSec * (0.85 + noise(i, 9) * 0.3)),
          delay: round2(-noise(i, 10) * drop.fallSec),
          opacity: round2(drop.opacity * (0.6 + noise(i, 11) * 0.4)),
        }))
      : [],
    splashes: drop
      ? times(drop.splashes, (i) => ({
          x: round2(5 + noise(i, 12) * 90),
          duration: round2(0.6 + noise(i, 13) * 0.5),
          delay: round2(-noise(i, 14)),
        }))
      : [],
  };
}

/**
 * Khí áp theo xu hướng (pressureTrendOf): kind = FALLING | STEADY | RISING, thời gian một vòng lan / thu và một vòng
 * xoáy ngắn dần khi áp suất biến đổi mạnh. null nếu thiếu xu hướng.
 */
export function pressureFx(trend) {
  if (!trend) return null;
  const t = clamp01(Math.abs(trend.delta) / PRESSURE_TREND.strongHpa);
  const ringSec = trend.key === 'STEADY' ? PRESSURE_FX.steadyRingSec : lerp(PRESSURE_FX.ringSec, t);
  return {
    kind: trend.key,
    spinSec: round2(lerp(PRESSURE_FX.spinSec, t)),
    ringSec: round2(ringSec),
    rings: times(PRESSURE_FX.rings, (i) => ({
      delay: round2((-i * ringSec) / PRESSURE_FX.rings),
      scale: round2(0.3 + (0.7 * i) / PRESSURE_FX.rings),
    })),
  };
}

/**
 * Đường xoắn ốc Archimedes nhiều nhánh quanh tâm (50, 50) trong viewBox 0 0 100 100. Đi ra ngoài thì xoắn theo
 * chiều kim đồng hồ, khớp với xoáy quay ngược chiều kim đồng hồ của vùng áp thấp ở Bắc bán cầu.
 */
export function spiralPath(arms = PRESSURE_FX.spiralArms, turns = PRESSURE_FX.spiralTurns, rMin = 4, rMax = 46) {
  const total = turns * 2 * Math.PI;
  const steps = Math.ceil(total / 0.25);
  return times(arms, (arm) => {
    const offset = (arm * 2 * Math.PI) / arms;
    const points = times(steps + 1, (s) => {
      const theta = (total * s) / steps;
      const r = rMin + ((rMax - rMin) * s) / steps;
      return `${(50 + r * Math.cos(theta + offset)).toFixed(1)} ${(50 + r * Math.sin(theta + offset)).toFixed(1)}`;
    });
    return `M${points.join('L')}`;
  }).join('');
}

/**
 * Tầm nhìn (km): độ rõ 0..1 của từng lớp núi (xa, giữa, gần) và các dải sương trôi, đậm dần khi tầm nhìn giảm
 * (thang log: 10 km -> 1 km thay đổi bằng 1 km -> 100 m). null nếu thiếu số liệu.
 */
export function visibilityFx(km) {
  if (!isNum(km)) return null;
  const v = Math.max(Number(km), VISIBILITY_FX.fogKm);
  const logRatio = (a, b) => Math.log(a / b);
  const fog = clamp01(logRatio(VISIBILITY_FX.clearKm, v) / logRatio(VISIBILITY_FX.clearKm, VISIBILITY_FX.fogKm));
  const bandSec = lerp(VISIBILITY_FX.bandSec, fog);
  return {
    layers: VISIBILITY_FX.layers.map((l) => round2(clamp01(logRatio(v, l.goneKm) / logRatio(l.fullKm, l.goneKm)))),
    bands: times(VISIBILITY_FX.bands, (i) => ({
      x: round2(-40 + noise(i, 1) * 120),
      y: round2(5 + noise(i, 2) * 65),
      width: round2(55 + noise(i, 3) * 40),
      duration: round2(bandSec * (0.8 + noise(i, 4) * 0.4)),
      delay: round2(-noise(i, 5) * bandSec),
      opacity: round2(lerp(VISIBILITY_FX.fogOpacity, fog) * (0.7 + noise(i, 6) * 0.3)),
    })),
  };
}

/** Độ ẩm (%): mực nước, tốc độ sóng và bọt khí nổi lên. null nếu thiếu số liệu. */
export function humidityFx(pct) {
  if (!isNum(pct)) return null;
  const level = clamp(Number(pct), 0, 100);
  const t = level / 100;
  return {
    level,
    waveSec: round2(lerp(HUMIDITY_FX.waveSec, t)),
    bubbles: times(lerp(HUMIDITY_FX.bubbles, t), (i) => ({
      x: round2(5 + noise(i, 1) * 90),
      offset: round2(noise(i, 2) * 80),
      size: round2(3 + noise(i, 3) * 4),
      duration: round2(2.2 + noise(i, 4) * 2),
      delay: round2(-noise(i, 5) * 4),
    })),
  };
}

/**
 * UV: mặt trời với số tia, độ dài tia, tốc độ quay, độ sáng quầng theo chỉ số; ban đêm (UV gần 0) là trăng và sao.
 * null nếu ban ngày mà thiếu chỉ số UV.
 */
export function uvFx(uv, isDay) {
  if (isDay === false && (!isNum(uv) || Number(uv) < UV_FX.nightMaxUv)) {
    return {
      night: true,
      stars: times(UV_FX.nightStars, (i) => ({
        x: round2(40 + noise(i, 1) * 45),
        y: round2(10 + noise(i, 2) * 75),
        size: round2(2 + noise(i, 3) * 2),
        delay: round2(-noise(i, 4) * 3),
      })),
    };
  }
  if (!isNum(uv)) return null;
  const t = clamp01(Number(uv) / UV_FX.maxUv);
  const count = Math.round(lerp(UV_FX.rays, t));
  const length = lerp(UV_FX.rayLength, t);
  return {
    night: false,
    glow: round2(lerp(UV_FX.glow, t)),
    spinSec: round2(lerp(UV_FX.spinSec, t)),
    rays: times(count, (i) => ({ angle: round2((360 / count) * i), length: round2(i % 2 ? length * 0.65 : length) })),
  };
}
