import { useTranslation } from 'react-i18next';
import { formatNumber } from '@/utils/format';
import { AQI_LEVELS } from '../../constants/levels';
import { aqiGaugePosition } from '../../utils/levels';

const CX = 100;
const CY = 100;
const R = 80;
const GAP_DEG = 1.6; // khe giữa các ô màu

const point = (deg, r = R) => {
  const rad = (deg * Math.PI) / 180;
  return [CX + r * Math.cos(rad), CY - r * Math.sin(rad)];
};

/** Cung từ góc a0 tới a1 (độ, 180 = trái, 0 = phải), đi theo chiều kim đồng hồ qua đỉnh. */
const arc = (a0, a1) => {
  const [x0, y0] = point(a0);
  const [x1, y1] = point(a1);
  return `M${x0},${y0} A${R},${R} 0 0 1 ${x1},${y1}`;
};

/**
 * Đồng hồ AQI nửa vòng: 6 ô màu bằng nhau theo mức (Tốt -> Nguy hại), ô của mức hiện tại đậm,
 * chấm đánh dấu vị trí AQI; số AQI ở giữa.
 */
export default function AqiGauge({ aqi, level }) {
  const { t } = useTranslation('forecast');
  const slice = 180 / AQI_LEVELS.length;
  const [mx, my] = point(180 - aqiGaugePosition(aqi, level) * 180);

  return (
    <svg
      viewBox="0 0 200 116"
      className="aq-gauge"
      role="img"
      aria-label={t('airQuality.gaugeLabel', { value: formatNumber(aqi, 0), level: level ? t(level.labelKey) : '-' })}
    >
      {AQI_LEVELS.map((l, i) => (
        <path
          key={l.key}
          d={arc(180 - i * slice - GAP_DEG / 2, 180 - (i + 1) * slice + GAP_DEG / 2)}
          stroke={l.color}
          className={`aq-gauge__seg ${l === level ? 'aq-gauge__seg--active' : ''}`}
        />
      ))}
      {level && <circle cx={mx} cy={my} r="8" fill="var(--panel)" stroke={level.color} className="aq-gauge__marker" />}
      <text x={CX} y={CY - 10} textAnchor="middle" className="aq-gauge__value tabular">
        {formatNumber(aqi, 0)}
      </text>
      <text x={CX} y={CY + 10} textAnchor="middle" className="aq-gauge__unit">
        {t('airQuality.scale')}
      </text>
    </svg>
  );
}
