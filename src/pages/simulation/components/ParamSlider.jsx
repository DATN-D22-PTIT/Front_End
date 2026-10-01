import { useTranslation } from 'react-i18next';
import { Slider } from 'primereact/slider';
import { signed } from '@/utils/format';

/**
 * Thanh chỉnh một thông số, hiển thị giá trị có dấu (vd. +2.0°C).
 * toDisplay: đổi giá trị nội bộ sang số hiển thị (vd. chênh lệch °C -> °F); giá trị gửi đi vẫn là giá trị nội bộ.
 */
export default function ParamSlider({ icon, label, unit, value, min, max, step, digits = 0, toDisplay = (v) => v, onChange }) {
  const { t } = useTranslation('simulation');
  return (
    <div className="param">
      <div className="row justify-content-between">
        <span className="row gap-6px param__label">
          <i className={icon} />
          {label}
        </span>
        <b className={`tabular param__value ${value > 0 ? 'param__value--up' : value < 0 ? 'param__value--down' : ''}`}>
          {signed(toDisplay(value), digits, unit)}
        </b>
      </div>
      <Slider value={value} min={min} max={max} step={step} onChange={(e) => onChange(e.value)} className="mt-3" />
      <div className="row param__range justify-content-between">
        <span>{signed(toDisplay(min), digits, unit)}</span>
        <span>{t('params.base')}</span>
        <span>{signed(toDisplay(max), digits, unit)}</span>
      </div>
    </div>
  );
}
