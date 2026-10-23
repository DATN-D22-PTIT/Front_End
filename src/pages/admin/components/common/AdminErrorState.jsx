import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Button } from 'primereact/button';
import { ROUTES } from '@/constants/routes';
import { getErrorMessage } from '@/utils/apiError';
import { accessErrorKind } from '../../utils/adminError';

const ICONS = { forbidden: 'pi pi-lock', unauthorized: 'pi pi-sign-in', other: 'pi pi-exclamation-circle' };

/**
 * Trạng thái lỗi của trang / một thẻ Quản trị: không có quyền quản trị (401 error.forbidden), hết phiên (401 / 403 hết hạn, kèm nút Đăng nhập),
 * lỗi khác (message của backend hoặc thông báo chung) kèm nút Thử lại.
 * @param compact  dạng gọn trong một khung (thẻ thống kê, bảng)
 */
export default function AdminErrorState({ error, onRetry, compact = false }) {
  const { t } = useTranslation('admin');
  const navigate = useNavigate();
  const kind = accessErrorKind(error) || 'other';
  const message = getErrorMessage(error, kind === 'other' ? t('errors.loadFailed') : undefined);

  return (
    <div className={`admin-error ${compact ? 'admin-error--compact' : 'panel'}`} role="alert">
      <i className={`${ICONS[kind]} admin-error__icon admin-error__icon--${kind}`} />
      <div className="stack gap-6px min-w-0">
        <b className="admin-error__title">{t(`errors.${kind}Title`)}</b>
        <span className="muted">{message}</span>
        {kind === 'forbidden' && <span className="faint text-12-5">{t('errors.forbiddenHint')}</span>}
      </div>
      <div className="admin-error__actions">
        {kind === 'unauthorized' ? (
          <Button label={t('common:actions.login')} icon="pi pi-sign-in" size="small" onClick={() => navigate(ROUTES.LOGIN)} />
        ) : (
          onRetry && <Button label={t('common:actions.retry')} icon="pi pi-refresh" size="small" outlined onClick={onRetry} />
        )}
      </div>
    </div>
  );
}
