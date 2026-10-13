import { useTranslation } from 'react-i18next';
import { SelectButton } from 'primereact/selectbutton';
import { HOURLY_METRICS } from '../../constants/hourlyMetrics';

/** Nút chọn chỉ số hiển thị trên biểu đồ theo giờ; màn hẹp cuộn ngang. */
export default function HourlyMetricSwitch({ value, onChange }) {
  const { t } = useTranslation('forecast');
  const options = HOURLY_METRICS.map((m) => ({ value: m.key, label: t(`hourly.metrics.${m.key}`), icon: m.icon }));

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
      className="metric-switch"
      aria-label={t('hourly.metricsLabel')}
    />
  );
}
