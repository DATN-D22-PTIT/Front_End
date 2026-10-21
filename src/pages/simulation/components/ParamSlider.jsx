import { useTranslation } from 'react-i18next';
import { Slider } from 'primereact/slider';
import { usePreferences } from '@/hooks/usePreferences';
import { PARAM_KINDS } from '@/constants/simulation';
import { formatParamValue, metricByParam, metricLabel } from '../utils/metrics';

/**
 * Thanh chỉnh một tham số theo /simulation/params (khoảng, bước, mặc định do backend trả), hiển thị giá trị có dấu theo đơn
 * vị người dùng chọn (vd. +3,6°F); giá trị gửi đi vẫn theo đơn vị backend (°C...). Kiểu DELTA: cộng thêm; PERCENT: % so với
 * giá trị nền. Nút khôi phục về giá trị mặc định.
 */
export default function ParamSlider({ param, value, onChange, disabled }) {
  const { t } = useTranslation('simulation');
  const { prefs } = usePreferences();
  const meta = metricByParam(param.key);
  const fmt = (v) => formatParamValue(param, v, prefs);
  const base = param.defaultValue ?? 0;
  const tone = value > base ? 'param__value--up' : value < base ? 'param__value--down' : '';
  const label = metricLabel(meta, param.key);

  return (
    <div className="param">
      <div className="row justify-content-between gap-6px">
        <span className="row gap-6px param__label">
          <i className={meta?.icon || 'pi pi-sliders-h'} />
          {label}
          <span className="faint text-11 param__kind">{t(param.kind === PARAM_KINDS.PERCENT ? 'params.kindPercent' : 'params.kindDelta')}</span>
        </span>
        <span className="row gap-6px">
          <b className={`tabular param__value ${tone}`}>{fmt(value)}</b>
          {value !== base && !disabled && (
            <button type="button" className="param__reset" onClick={() => onChange(base)} aria-label={t('params.reset', { name: label })} title={t('params.reset', { name: label })}>
              <i className="pi pi-undo" />
            </button>
          )}
        </span>
      </div>
      <Slider
        value={value}
        min={param.min}
        max={param.max}
        step={param.step}
        onChange={(e) => onChange(e.value)}
        className="mt-3"
        disabled={disabled}
        aria-label={label}
      />
      <div className="row param__range justify-content-between">
        <span>{fmt(param.min)}</span>
        <span>{t('params.base')}</span>
        <span>{fmt(param.max)}</span>
      </div>
    </div>
  );
}
