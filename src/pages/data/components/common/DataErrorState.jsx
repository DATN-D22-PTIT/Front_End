import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import { getErrorMessage, isTokenExpiredError } from '@/utils/apiError';

/**
 * Lỗi tải dữ liệu của một thẻ / khung trang Dữ liệu & AI: 403 (không có quyền), lỗi khác (message của backend, vd. dịch vụ
 * mô phỏng chưa chạy) kèm nút Thử lại. Hết phiên đăng nhập do axiosClient + RequireAccess xử lý (về trang đăng nhập).
 */
export default function DataErrorState({ error, onRetry }) {
  const { t } = useTranslation('data');
  const forbidden = error?.response?.status === 403 && !isTokenExpiredError(error);

  return (
    <div className="data-error" role="alert">
      <i className={`pi ${forbidden ? 'pi-lock' : 'pi-exclamation-circle'} data-error__icon`} />
      <div className="stack gap-6px min-w-0 data-error__text">
        <b>{t(forbidden ? 'errors.forbiddenTitle' : 'errors.loadTitle')}</b>
        <span className="muted">{getErrorMessage(error, t('errors.loadFailed'))}</span>
      </div>
      {onRetry && !forbidden && <Button label={t('common:actions.retry')} icon="pi pi-refresh" size="small" outlined onClick={onRetry} />}
    </div>
  );
}
