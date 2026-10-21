import { useTranslation } from 'react-i18next';
import { SelectButton } from 'primereact/selectbutton';
import { SIM_METRICS } from '@/constants/simulation';

/** Chọn chỉ số hiển thị (bản đồ, bảng, biểu đồ) - 6 chỉ số của M3; màn hẹp cuộn ngang. */
export default function MetricSwitch({ value, onChange }) {
  const { t } = useTranslation('simulation');
  const options = SIM_METRICS.map((m) => ({ value: m.key, label: t(m.labelKey), icon: m.icon }));
  return (
    <SelectButton
      value={value}
      options={options}
      onChange={(e) => e.value && onChange(e.value)}
      itemTemplate={(o) => (
        <span className="row gap-6px">
          <i className={o.icon} />
          <span>{o.label}</span>
        </span>
      )}
      className="sim-metric-switch"
      aria-label={t('result.metric')}
    />
  );
}
