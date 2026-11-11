import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { Dropdown } from 'primereact/dropdown';
import { dataApi } from '@/services/dataApi';
import { useToast } from '@/hooks/useToast';
import { DATA_FORM_LIMITS, MODEL_PURPOSES } from '@/constants/data';
import { getErrorMessage, getFieldErrors } from '@/utils/apiError';
import FormField from '@/components/ui/FormField';
import { useLastValue } from '@/pages/admin/hooks/useLastValue';
import { toObject, toRows } from '../../utils/keyValue';
import { optional, validateModel } from '../../utils/forms';
import KeyValueEditor from '../common/KeyValueEditor';

/** Mã lỗi của POST / PUT /data/models → ô hiện lỗi (message của backend đã dịch theo Accept-Language). */
const ERROR_FIELDS = { 'data.model.duplicate': 'version' };

const toForm = (m) => ({
  name: m?.name ?? '',
  version: m?.version ?? '',
  purpose: m?.purpose ?? MODEL_PURPOSES[0],
  framework: m?.framework ?? '',
  artifactPath: m?.artifactPath ?? '',
  metrics: toRows(m?.metrics),
  changelog: m?.changelog ?? '',
});

/**
 * Đăng ký (POST /data/models → DRAFT) / sửa (PUT /data/models/{id}) phiên bản model AI, chỉ Quản trị viên.
 * Model đang triển khai không đổi được đường dẫn artifact. trainingInfo (do script huấn luyện ghi) giữ nguyên khi sửa.
 * @param state   { model: null } = đăng ký mới, { model } = sửa, null = đóng
 */
export default function ModelFormDialog({ state, onHide, onSaved }) {
  const { t } = useTranslation('data');
  const toast = useToast();
  const shown = useLastValue(state);
  const model = shown?.model ?? null;
  const editing = Boolean(model);
  const lockArtifact = model?.status === 'DEPLOYED';
  const [form, setForm] = useState(() => toForm(null));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (state) {
      setForm(toForm(state.model));
      setErrors({});
    }
  }, [state]);

  const purposeOptions = useMemo(() => MODEL_PURPOSES.map((value) => ({ value, label: t(`modelPurposes.${value}`) })), [t]);
  const set = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((er) => ({ ...er, [field]: undefined }));
  };
  const bind = (field) => ({ id: `mf-${field}`, value: form[field], onChange: (e) => set(field, e.target.value) });
  const invalid = (field) => (errors[field] ? 'p-invalid' : '');

  const submit = async (e) => {
    e?.preventDefault();
    const v = validateModel(form);
    setErrors(v);
    if (Object.keys(v).length) return;
    const payload = {
      name: form.name.trim(),
      version: form.version.trim(),
      purpose: form.purpose,
      framework: optional(form.framework),
      artifactPath: form.artifactPath.trim(),
      metrics: toObject(form.metrics),
      changelog: optional(form.changelog),
      ...(editing && model.trainingInfo ? { trainingInfo: model.trainingInfo } : {}),
    };
    setSaving(true);
    try {
      const saved = editing ? await dataApi.updateModel(model.id, payload) : await dataApi.createModel(payload);
      toast.success(t(editing ? 'models.form.updated' : 'models.form.created', { name: payload.name, version: payload.version }));
      onSaved?.(saved);
      onHide();
    } catch (err) {
      const field = ERROR_FIELDS[err?.response?.data?.code];
      const message = getErrorMessage(err, t('models.form.failed'));
      setErrors({ ...getFieldErrors(err), ...(field ? { [field]: message } : {}) });
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      header={t(editing ? 'models.form.editHeader' : 'models.form.createHeader')}
      visible={Boolean(state)}
      onHide={onHide}
      className="data-dialog data-dialog--form"
      modal
      footer={
        <>
          <Button label={t('common:actions.cancel')} text onClick={onHide} disabled={saving} />
          <Button
            label={t(editing ? 'common:actions.saveChanges' : 'models.form.submit')}
            icon={editing ? 'pi pi-check' : 'pi pi-plus'}
            onClick={submit}
            loading={saving}
          />
        </>
      }
    >
      <form onSubmit={submit} noValidate>
        {!editing && <p className="muted mt-0">{t('models.form.createHint')}</p>}
        <div className="data-form__pair">
          <FormField id="mf-name" label={t('models.fields.name')} error={errors.name} required>
            <InputText {...bind('name')} maxLength={DATA_FORM_LIMITS.NAME_MAX} className={invalid('name')} autoComplete="off" />
          </FormField>
          <FormField id="mf-version" label={t('models.fields.version')} error={errors.version} required>
            <InputText {...bind('version')} maxLength={DATA_FORM_LIMITS.VERSION_MAX} className={invalid('version')} placeholder={t('models.form.versionPlaceholder')} autoComplete="off" />
          </FormField>
        </div>
        <div className="data-form__pair">
          <FormField id="mf-purpose" label={t('models.fields.purpose')} error={errors.purpose} required>
            <Dropdown
              inputId="mf-purpose"
              value={form.purpose}
              options={purposeOptions}
              onChange={(e) => set('purpose', e.value)}
              placeholder={t('models.form.choosePurpose')}
              className={`w-full ${invalid('purpose')}`}
            />
          </FormField>
          <FormField id="mf-framework" label={t('models.fields.framework')} error={errors.framework}>
            <InputText {...bind('framework')} maxLength={DATA_FORM_LIMITS.NAME_MAX} placeholder={t('models.form.frameworkPlaceholder')} />
          </FormField>
        </div>
        <FormField
          id="mf-artifactPath"
          label={t('models.fields.artifactPath')}
          error={errors.artifactPath}
          hint={t(lockArtifact ? 'models.form.artifactLocked' : 'models.form.artifactHint')}
          required
        >
          <InputText
            {...bind('artifactPath')}
            maxLength={DATA_FORM_LIMITS.TEXT_MAX}
            className={`data-mono ${invalid('artifactPath')}`}
            disabled={lockArtifact}
            autoComplete="off"
          />
        </FormField>
        <FormField id="mf-metrics" label={t('models.fields.metrics')} error={errors.metrics} hint={t('models.form.metricsHint')}>
          <KeyValueEditor
            id="mf-metrics"
            rows={form.metrics}
            onChange={(rows) => set('metrics', rows)}
            keyPlaceholder={t('models.form.metricKeyPlaceholder')}
            valuePlaceholder={t('models.form.metricValuePlaceholder')}
            invalid={Boolean(errors.metrics)}
          />
        </FormField>
        <FormField id="mf-changelog" label={t('models.fields.changelog')} error={errors.changelog}>
          <InputTextarea {...bind('changelog')} rows={3} autoResize maxLength={DATA_FORM_LIMITS.CHANGELOG_MAX} className="w-full" />
        </FormField>
        {/* Enter trong ô nhập gửi form (nút Lưu nằm ở footer của Dialog, ngoài thẻ form). */}
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </form>
    </Dialog>
  );
}
