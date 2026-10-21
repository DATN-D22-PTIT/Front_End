import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Button } from 'primereact/button';
import { QUERY_PARAMS, ROUTES, withQuery } from '@/constants/routes';
import { AVAILABILITY_REASONS, DATA_MODELS_TAB } from '@/constants/simulation';
import { getErrorMessage } from '@/utils/apiError';
import { availabilityMessage, modelLabel } from '../utils/run';

/** Thẻ Model AI của trang Dữ liệu & AI (nơi đăng ký / triển khai model). */
const DATA_MODELS_URL = withQuery(ROUTES.DATA, { [QUERY_PARAMS.TAB]: DATA_MODELS_TAB });

/**
 * Trạng thái chạy được mô phỏng (GET /simulation/availability) ngay trên nút Chạy: sẵn sàng (model nào), hoặc banner lý do
 * chưa chạy được - chưa có model triển khai / model chưa nạp (kèm liên kết Dữ liệu & AI), máy chủ AI ngoại tuyến (kèm nút
 * kiểm tra lại) - hoặc lỗi khi kiểm tra.
 *
 * @param state      { data, error, loading } của useAvailability
 * @param onRecheck  kiểm tra lại
 */
export default function AvailabilityBanner({ state, onRecheck }) {
  const { t } = useTranslation('simulation');
  const { data, error, loading } = state;

  if (loading && !data) {
    return (
      <div className="sim-availability sim-availability--checking" role="status">
        <i className="pi pi-spin pi-spinner" />
        <span>{t('availability.checking')}</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="sim-banner sim-banner--warning" role="alert">
        <i className="pi pi-exclamation-triangle sim-banner__icon" />
        <div className="sim-banner__body">
          <b>{t('availability.checkFailed')}</b>
          <span>{getErrorMessage(error)}</span>
        </div>
        <Button label={t('availability.recheck')} icon="pi pi-refresh" size="small" text onClick={onRecheck} loading={loading} />
      </div>
    );
  }

  if (data?.available) {
    return (
      <div className="sim-availability sim-availability--ok" role="status">
        <i className="pi pi-check-circle" />
        <span>{t('availability.ready', { model: modelLabel(data.model) || '-' })}</span>
      </div>
    );
  }

  const needsModel = data?.reason === AVAILABILITY_REASONS.NO_MODEL || data?.reason === AVAILABILITY_REASONS.MODEL_NOT_LOADED;
  return (
    <div className="sim-banner sim-banner--warning" role="alert">
      <i className={`pi ${data?.reason === AVAILABILITY_REASONS.ENGINE_DOWN ? 'pi-server' : 'pi-info-circle'} sim-banner__icon`} />
      <div className="sim-banner__body">
        <b>{t('availability.unavailableTitle')}</b>
        <span>{availabilityMessage(data)}</span>
        <span className="sim-banner__actions">
          {needsModel && (
            <Link to={DATA_MODELS_URL} className="sim-banner__link">
              <i className="pi pi-external-link" /> {t('availability.openData')}
            </Link>
          )}
          <Button label={t('availability.recheck')} icon="pi pi-refresh" size="small" text className="p-0" onClick={onRecheck} loading={loading} />
        </span>
      </div>
    </div>
  );
}
