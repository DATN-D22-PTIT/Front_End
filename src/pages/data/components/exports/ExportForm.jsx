import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SelectButton } from 'primereact/selectbutton';
import { MultiSelect } from 'primereact/multiselect';
import { Calendar } from 'primereact/calendar';
import { Button } from 'primereact/button';
import { dataApi } from '@/services/dataApi';
import { useToast } from '@/hooks/useToast';
import { EXPORT_FORM_DATASETS, EXPORT_METRIC_DATASETS, EXPORT_REGION_CHIPS, WEATHER_METRICS } from '@/constants/data';
import { getErrorMessage, getFieldErrors } from '@/utils/apiError';
import FormField from '@/components/ui/FormField';
import { dateRangeParams } from '@/pages/admin/utils/audit';
import { defaultRange } from '../../utils/dates';

const initialForm = () => ({ dataset: EXPORT_FORM_DATASETS[0], regionCodes: [], range: defaultRange(), metrics: [] });

/**
 * Tạo yêu cầu xuất Excel (UC5.3, POST /data/exports): bộ dữ liệu, tỉnh / thành (bỏ trống = tất cả), khoảng ngày (bỏ trống =
 * toàn bộ), chỉ số (dữ liệu thực đo; bỏ trống = tất cả). File .xlsx được tạo nền, tải ở danh sách bên cạnh.
 * @param onCreated  (job) => void sau khi tạo
 */
export default function ExportForm({ provinces, onCreated }) {
  const { t, i18n } = useTranslation('data');
  const toast = useToast();
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const withMetrics = EXPORT_METRIC_DATASETS.includes(form.dataset);

  const set = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const datasetOptions = useMemo(() => EXPORT_FORM_DATASETS.map((value) => ({ value, label: t(`datasets.${value}`) })), [t]);
  const metricOptions = useMemo(() => WEATHER_METRICS.map((m) => ({ value: m.key, label: t(m.labelKey) })), [t]);

  const submit = async (e) => {
    e?.preventDefault();
    setSaving(true);
    try {
      const job = await dataApi.createExport({
        dataset: form.dataset,
        regionCodes: form.regionCodes.length ? form.regionCodes : undefined,
        ...dateRangeParams(form.range),
        metrics: withMetrics && form.metrics.length ? form.metrics : undefined,
      });
      toast.success(t('exports.created'));
      onCreated?.(job);
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err, t('exports.createFailed')));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="panel" onSubmit={submit} noValidate>
      <div className="panel__header">
        <h3 className="panel__title">{t('exports.formTitle')}</h3>
      </div>
      <div className="panel__body">
        <p className="muted mt-0">{t('exports.hint')}</p>
        <FormField id="ex-dataset" label={t('exports.fields.dataset')} error={errors.dataset} required>
          <SelectButton
            id="ex-dataset"
            value={form.dataset}
            options={datasetOptions}
            onChange={(e) => e.value && set('dataset', e.value)}
            className="data-select-wrap"
          />
        </FormField>
        <FormField id="ex-regions" label={t('exports.fields.regions')} error={errors.regionCodes} hint={t('exports.regionsHint')}>
          <MultiSelect
            inputId="ex-regions"
            value={form.regionCodes}
            options={provinces}
            optionLabel="name"
            optionValue="code"
            onChange={(e) => set('regionCodes', e.value)}
            filter
            display="chip"
            maxSelectedLabels={EXPORT_REGION_CHIPS}
            selectedItemsLabel={t('exports.regionsSelected', { count: form.regionCodes.length })}
            placeholder={t('filters.allProvinces')}
            className="w-full"
          />
        </FormField>
        <FormField id="ex-range" label={t('filters.range')} error={errors.from || errors.to} hint={t('exports.rangeHint')}>
          <Calendar
            inputId="ex-range"
            locale={i18n.language}
            value={form.range}
            onChange={(e) => set('range', e.value)}
            selectionMode="range"
            placeholder={t('exports.rangeAll')}
            maxDate={new Date()}
            showIcon
            readOnlyInput
            showButtonBar
            className="w-full"
          />
        </FormField>
        {withMetrics && (
          <FormField id="ex-metrics" label={t('exports.fields.metrics')} error={errors.metrics} hint={t('exports.metricsHint')}>
            <MultiSelect
              inputId="ex-metrics"
              value={form.metrics}
              options={metricOptions}
              onChange={(e) => set('metrics', e.value)}
              display="chip"
              placeholder={t('exports.allMetrics')}
              className="w-full"
            />
          </FormField>
        )}
        <div className="row gap-10 data-form__actions">
          <Button type="button" label={t('common:actions.reset')} text onClick={() => setForm(initialForm())} disabled={saving} />
          <Button type="submit" label={t('exports.submit')} icon="pi pi-file-excel" loading={saving} />
        </div>
      </div>
    </form>
  );
}
