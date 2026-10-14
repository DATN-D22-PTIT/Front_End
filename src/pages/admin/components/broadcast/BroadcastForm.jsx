import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { Dropdown } from 'primereact/dropdown';
import { SelectButton } from 'primereact/selectbutton';
import { Button } from 'primereact/button';
import { confirmDialog } from 'primereact/confirmdialog';
import { useToast } from '@/hooks/useToast';
import { adminApi } from '@/services/adminApi';
import { getErrorMessage, getFieldErrors } from '@/utils/apiError';
import FormField from '@/components/ui/FormField';
import { BROADCAST_FORM, BROADCAST_SEVERITY } from '../../constants/admin';
import { validateBroadcast } from '../../utils/adminForms';

const INITIAL = {
  title: '',
  content: '',
  severity: BROADCAST_FORM.DEFAULT_SEVERITY,
  link: '',
  expiresInHours: BROADCAST_FORM.DEFAULT_EXPIRY_HOURS,
};

/**
 * Soạn và gửi thông báo hệ thống tới mọi người dùng (POST /notifications/broadcast) sau khi xác nhận.
 * Người dùng nhận được nếu bật loại "Thông báo hệ thống" trong cài đặt thông báo.
 * @param onSent  ({ id, createdAt }) => void, vd. tải lại danh sách đã gửi
 */
export default function BroadcastForm({ onSent }) {
  const { t } = useTranslation('admin');
  const toast = useToast();
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);

  const set = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((er) => ({ ...er, [field]: undefined }));
  };

  // SelectButton lấy optionLabel làm aria-label; nút hiện biểu tượng + nhãn.
  const severityOptions = useMemo(
    () => Object.entries(BROADCAST_SEVERITY).map(([value, s]) => ({ value, label: t(s.labelKey), icon: s.icon, tone: s.tone })),
    [t],
  );
  const expiryOptions = useMemo(
    () =>
      BROADCAST_FORM.EXPIRY_HOURS.map((h) => ({
        value: h,
        label: h % 24 === 0 ? t('broadcast.expiry.days', { count: h / 24 }) : t('broadcast.expiry.hours', { count: h }),
      })),
    [t],
  );

  const send = async () => {
    setSending(true);
    try {
      const res = await adminApi.broadcast({
        title: form.title.trim(),
        content: form.content.trim(),
        severity: form.severity,
        link: form.link.trim() || undefined,
        expiresInHours: form.expiresInHours,
      });
      toast.success(t('broadcast.sent', { title: form.title.trim() }));
      setForm(INITIAL);
      onSent?.(res);
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err, t('broadcast.failed')));
    } finally {
      setSending(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    const v = validateBroadcast(form);
    setErrors(v);
    if (Object.keys(v).length) return;
    confirmDialog({
      header: t('broadcast.confirm.header'),
      message: t('broadcast.confirm.message', { title: form.title.trim() }),
      icon: 'pi pi-megaphone',
      acceptLabel: t('broadcast.confirm.accept'),
      rejectLabel: t('common:actions.cancel'),
      accept: send,
    });
  };

  const counter = (field, max) => (
    <span className="admin-broadcast__counter tabular">
      {form[field].length}/{max}
    </span>
  );

  return (
    <form className="panel admin-broadcast__form" onSubmit={submit} noValidate>
      <div className="panel__header">
        <h3 className="panel__title">{t('broadcast.formTitle')}</h3>
      </div>
      <div className="panel__body">
        <p className="muted mt-0">{t('broadcast.hint')}</p>
        <FormField id="bc-title" label={t('broadcast.fields.title')} error={errors.title} required>
          <InputText
            id="bc-title"
            value={form.title}
            onChange={(e) => set('title', e.target.value)}
            maxLength={BROADCAST_FORM.TITLE_MAX}
            className={errors.title ? 'p-invalid' : ''}
          />
          {counter('title', BROADCAST_FORM.TITLE_MAX)}
        </FormField>
        <FormField id="bc-content" label={t('broadcast.fields.content')} error={errors.content} required>
          <InputTextarea
            id="bc-content"
            value={form.content}
            onChange={(e) => set('content', e.target.value)}
            rows={4}
            autoResize
            maxLength={BROADCAST_FORM.CONTENT_MAX}
            className={errors.content ? 'p-invalid' : ''}
          />
          {counter('content', BROADCAST_FORM.CONTENT_MAX)}
        </FormField>
        <FormField id="bc-severity" label={t('broadcast.fields.severity')} error={errors.severity}>
          <SelectButton
            id="bc-severity"
            value={form.severity}
            options={severityOptions}
            onChange={(e) => e.value && set('severity', e.value)}
            itemTemplate={(o) => (
              <span className={`row gap-6px admin-broadcast__sev admin-broadcast__sev--${o.tone}`}>
                <i className={o.icon} />
                {o.label}
              </span>
            )}
            className="admin-broadcast__severity"
          />
        </FormField>
        <div className="admin-form__pair">
          <FormField id="bc-expiry" label={t('broadcast.fields.expiresIn')} error={errors.expiresInHours}>
            <Dropdown inputId="bc-expiry" value={form.expiresInHours} options={expiryOptions} onChange={(e) => set('expiresInHours', e.value)} />
          </FormField>
          <FormField id="bc-link" label={t('broadcast.fields.link')} error={errors.link} hint={t('broadcast.linkHint')}>
            <InputText
              id="bc-link"
              value={form.link}
              onChange={(e) => set('link', e.target.value)}
              maxLength={BROADCAST_FORM.LINK_MAX}
              placeholder={t('broadcast.linkPlaceholder')}
              className={errors.link ? 'p-invalid' : ''}
            />
          </FormField>
        </div>
        <div className="row justify-content-end">
          <Button type="submit" label={t('broadcast.submit')} icon="pi pi-send" loading={sending} />
        </div>
      </div>
    </form>
  );
}
