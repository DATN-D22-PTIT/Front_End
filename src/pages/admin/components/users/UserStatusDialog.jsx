import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import { InputTextarea } from 'primereact/inputtextarea';
import { useToast } from '@/hooks/useToast';
import { adminApi } from '@/services/adminApi';
import { getErrorMessage } from '@/utils/apiError';
import FormField from '@/components/ui/FormField';
import { USER_STATUS_REASON_MAX } from '../../constants/admin';
import { useLastValue } from '../../hooks/useLastValue';

/**
 * Xác nhận khóa / mở khóa tài khoản (PUT /admin/users/{id}/status) kèm lý do (không bắt buộc, ghi vào nhật ký).
 * Khóa: người dùng bị đăng xuất khỏi mọi thiết bị và không đăng nhập được nữa.
 */
export default function UserStatusDialog({ user, onHide, onSaved }) {
  const { t } = useTranslation('admin');
  const toast = useToast();
  const shown = useLastValue(user);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const locking = shown?.status !== 'LOCKED';
  const k = locking ? 'users.lock' : 'users.unlock';

  useEffect(() => {
    if (user) setReason('');
  }, [user]);

  const submit = async () => {
    setSaving(true);
    try {
      await adminApi.updateStatus(user.id, locking ? 'LOCKED' : 'ACTIVE', reason.trim() || undefined);
      toast.success(t(`${k}.done`, { name: user.fullName }));
      onSaved?.();
      onHide();
    } catch (err) {
      toast.error(getErrorMessage(err, t(`${k}.failed`)));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      header={t(`${k}.header`)}
      visible={Boolean(user)}
      onHide={onHide}
      className="admin-dialog admin-dialog--sm"
      modal
      footer={
        <>
          <Button label={t('common:actions.cancel')} text onClick={onHide} disabled={saving} />
          <Button
            label={t(`${k}.accept`)}
            icon={locking ? 'pi pi-lock' : 'pi pi-lock-open'}
            severity={locking ? 'danger' : undefined}
            onClick={submit}
            loading={saving}
          />
        </>
      }
    >
      {shown && (
        <div className="stack gap-16">
          <div className="row gap-10 align-items-start">
            <i className={`${locking ? 'pi pi-lock' : 'pi pi-lock-open'} admin-status__icon ${locking ? 'admin-status__icon--lock' : ''}`} />
            <span>{t(`${k}.message`, { name: shown.fullName })}</span>
          </div>
          <FormField id="us-reason" label={t('users.statusReason')} hint={t('users.statusReasonHint')}>
            <InputTextarea
              id="us-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              autoResize
              maxLength={USER_STATUS_REASON_MAX}
              className="w-full"
            />
          </FormField>
        </div>
      )}
    </Dialog>
  );
}
