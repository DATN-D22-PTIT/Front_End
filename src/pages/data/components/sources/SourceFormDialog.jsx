import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import { ProgressSpinner } from 'primereact/progressspinner';
import { dataApi } from '@/services/dataApi';
import { useToast } from '@/hooks/useToast';
import { CONNECTION_METHODS, DATA_FORM_LIMITS, SOURCE_TYPES } from '@/constants/data';
import { getErrorMessage, getFieldErrors } from '@/utils/apiError';
import FormField from '@/components/ui/FormField';
import { useAdminQuery } from '@/pages/admin/hooks/useAdminQuery';
import { useLastValue } from '@/pages/admin/hooks/useLastValue';
import { toObject, toRows } from '../../utils/keyValue';
import { optional, validateSource } from '../../utils/forms';
import DataErrorState from '../common/DataErrorState';
import KeyValueEditor from '../common/KeyValueEditor';

const HTTP_CONFLICT = 409;

const toForm = (s) => ({
  code: s?.code ?? '',
  name: s?.name ?? '',
  type: s?.type ?? null,
  connectionMethod: s?.connectionMethod ?? null,
  endpointUrl: s?.endpointUrl ?? '',
  coverageArea: s?.coverageArea ?? '',
  config: toRows(s?.config),
});

const fetchSource = (params, options) => dataApi.getSource(params.code, options);

/**
 * Thêm (POST /data/sources) / sửa (PUT /data/sources/{code}) nguồn dữ liệu, chỉ Quản trị viên. Sửa thì tải chi tiết
 * (kèm config) trước; mã nguồn không đổi được. Mã trùng (409) hiện dưới ô Mã.
 * @param state  { source: null } = thêm mới, { source } = sửa, null = đóng
 */
export default function SourceFormDialog({ state, onHide, onSaved }) {
  const { t } = useTranslation('data');
  const toast = useToast();
  const shown = useLastValue(state);
  const code = shown?.source?.code ?? null;
  const editing = Boolean(code);
  const detail = useAdminQuery(fetchSource, { code }, { enabled: Boolean(state?.source) });
  const loaded = !editing || detail.data?.code === code;
  const [form, setForm] = useState(() => toForm(null));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!state) return;
    setErrors({});
    if (!state.source) setForm(toForm(null));
  }, [state]);

  // Sửa: điền form khi tải xong chi tiết của đúng nguồn đang mở.
  useEffect(() => {
    if (state?.source && detail.data?.code === state.source.code) setForm(toForm(detail.data));
  }, [state, detail.data]);

  const typeOptions = useMemo(() => SOURCE_TYPES.map((value) => ({ value, label: t(`sourceTypes.${value}`) })), [t]);
  const methodOptions = useMemo(() => CONNECTION_METHODS.map((value) => ({ value, label: t(`connectionMethods.${value}`) })), [t]);
  const set = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((er) => ({ ...er, [field]: undefined }));
  };
  const bind = (field) => ({ id: `sf-${field}`, value: form[field], onChange: (e) => set(field, e.target.value) });
  const invalid = (field) => (errors[field] ? 'p-invalid' : '');

  const submit = async (e) => {
    e?.preventDefault();
    if (!loaded) return;
    const v = validateSource(form, !editing);
    setErrors(v);
    if (Object.keys(v).length) return;
    const payload = {
      name: form.name.trim(),
      type: form.type,
      connectionMethod: form.connectionMethod,
      endpointUrl: optional(form.endpointUrl),
      coverageArea: optional(form.coverageArea),
      config: toObject(form.config),
    };
    setSaving(true);
    try {
      const saved = editing ? await dataApi.updateSource(code, payload) : await dataApi.createSource({ code: form.code.trim(), ...payload });
      toast.success(t(editing ? 'sources.form.updated' : 'sources.form.created', { name: payload.name }));
      onSaved?.(saved);
      onHide();
    } catch (err) {
      const message = getErrorMessage(err, t('sources.form.failed'));
      const codeConflict = !editing && err?.response?.status === HTTP_CONFLICT;
      setErrors({ ...getFieldErrors(err), ...(codeConflict ? { code: message } : {}) });
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      header={editing ? t('sources.form.editHeader', { code }) : t('sources.form.createHeader')}
      visible={Boolean(state)}
      onHide={onHide}
      className="data-dialog data-dialog--form"
      modal
      footer={
        <>
          <Button label={t('common:actions.cancel')} text onClick={onHide} disabled={saving} />
          <Button
            label={t(editing ? 'common:actions.saveChanges' : 'sources.form.submit')}
            icon={editing ? 'pi pi-check' : 'pi pi-plus'}
            onClick={submit}
            loading={saving}
            disabled={!loaded}
          />
        </>
      }
    >
      {editing && detail.error && !loaded && <DataErrorState error={detail.error} onRetry={detail.reload} />}
      {editing && !detail.error && !loaded && (
        <div className="data-loading">
          <ProgressSpinner className="data-loading__spinner" strokeWidth="4" />
        </div>
      )}
      {loaded && (
        <form onSubmit={submit} noValidate>
          <div className="data-form__pair">
            <FormField id="sf-code" label={t('sources.fields.code')} error={errors.code} hint={editing ? undefined : t('sources.form.codeHint')} required>
              <InputText
                id="sf-code"
                value={form.code}
                onChange={(e) => set('code', e.target.value.toUpperCase())}
                maxLength={DATA_FORM_LIMITS.CODE_MAX}
                className={`data-mono ${invalid('code')}`}
                disabled={editing}
                autoComplete="off"
              />
            </FormField>
            <FormField id="sf-name" label={t('sources.fields.name')} error={errors.name} required>
              <InputText {...bind('name')} maxLength={DATA_FORM_LIMITS.NAME_MAX} className={invalid('name')} autoComplete="off" />
            </FormField>
          </div>
          <div className="data-form__pair">
            <FormField id="sf-type" label={t('sources.fields.type')} error={errors.type} required>
              <Dropdown
                inputId="sf-type"
                value={form.type}
                options={typeOptions}
                onChange={(e) => set('type', e.value)}
                placeholder={t('sources.form.choose')}
                className={`w-full ${invalid('type')}`}
              />
            </FormField>
            <FormField id="sf-connectionMethod" label={t('sources.fields.connectionMethod')} error={errors.connectionMethod} required>
              <Dropdown
                inputId="sf-connectionMethod"
                value={form.connectionMethod}
                options={methodOptions}
                onChange={(e) => set('connectionMethod', e.value)}
                placeholder={t('sources.form.choose')}
                className={`w-full ${invalid('connectionMethod')}`}
              />
            </FormField>
          </div>
          <FormField id="sf-endpointUrl" label={t('sources.fields.endpointUrl')} error={errors.endpointUrl} hint={t('sources.form.urlHint')}>
            <InputText {...bind('endpointUrl')} type="url" maxLength={DATA_FORM_LIMITS.TEXT_MAX} className={`data-mono ${invalid('endpointUrl')}`} autoComplete="off" />
          </FormField>
          <FormField id="sf-coverageArea" label={t('sources.fields.coverageArea')} error={errors.coverageArea}>
            <InputText {...bind('coverageArea')} maxLength={DATA_FORM_LIMITS.NAME_MAX} placeholder={t('sources.form.coveragePlaceholder')} />
          </FormField>
          <FormField id="sf-config" label={t('sources.fields.config')} error={errors.config} hint={t('sources.form.configHint')}>
            <KeyValueEditor id="sf-config" rows={form.config} onChange={(rows) => set('config', rows)} invalid={Boolean(errors.config)} />
          </FormField>
          {/* Enter trong ô nhập gửi form (nút Lưu nằm ở footer của Dialog, ngoài thẻ form). */}
          <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
        </form>
      )}
    </Dialog>
  );
}
