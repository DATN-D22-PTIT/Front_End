import { Slider } from 'primereact/slider';
import { signed } from '@/utils/format';

/** Thanh chỉnh một thông số, hiển thị giá trị có dấu (vd. +2.0°C). */
export default function ParamSlider({ icon, label, unit, value, min, max, step, digits = 0, onChange }) {
  return (
    <div className="param">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span className="row gap-6px param__label">
          <i className={icon} />
          {label}
        </span>
        <b className={`tabular param__value ${value > 0 ? 'param__value--up' : value < 0 ? 'param__value--down' : ''}`}>
          {signed(value, digits, unit)}
        </b>
      </div>
      <Slider value={value} min={min} max={max} step={step} onChange={(e) => onChange(e.value)} className="mt-3" />
      <div className="row param__range" style={{ justifyContent: 'space-between' }}>
        <span>
          {min}
          {unit}
        </span>
        <span>Gốc</span>
        <span>
          +{max}
          {unit}
        </span>
      </div>
    </div>
  );
}
