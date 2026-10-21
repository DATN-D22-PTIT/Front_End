import { useTranslation } from 'react-i18next';
import { ProgressBar } from 'primereact/progressbar';
import { Button } from 'primereact/button';
import { ACTIVE_SESSION_STATUSES, SESSION_DONE, SESSION_STATES } from '@/constants/simulation';
import { getErrorMessage } from '@/utils/apiError';
import StatusPill from './StatusPill';

/**
 * Tiến độ một phiên mô phỏng đang chạy (hỏi lại trạng thái bằng useSessionPoll): thanh tiến độ theo progress 0-100, lỗi khi
 * thất bại, nút mở kết quả.
 *
 * @param session  phiên (status, progress, errorMessage) | null khi đang tải lần đầu
 * @param onOpen   mở chi tiết phiên
 */
export default function RunProgress({ session, error, onOpen, onRetry }) {
  const { t } = useTranslation('simulation');
  if (error && !session) {
    return (
      <div className="sim-run sim-run--failed" role="alert">
        <span>{getErrorMessage(error)}</span>
        {onRetry && <Button label={t('common:actions.retry')} icon="pi pi-refresh" size="small" text onClick={onRetry} />}
      </div>
    );
  }
  const status = session?.status;
  const active = !session || ACTIVE_SESSION_STATUSES.includes(status);
  const progress = Math.max(0, Math.min(100, Math.round(session?.progress ?? 0)));

  return (
    <div className={`sim-run ${status === SESSION_STATES.FAILED ? 'sim-run--failed' : ''}`} role="status" aria-live="polite">
      <div className="row justify-content-between gap-10">
        <span className="row gap-6px">
          {session ? <StatusPill status={status} /> : <i className="pi pi-spin pi-spinner" />}
          <span className="faint text-12-5">{active ? t('run.running', { progress }) : status === SESSION_DONE ? t('run.done') : t('run.failed')}</span>
        </span>
        {session?.id && onOpen && (
          <Button label={t('run.open')} icon="pi pi-arrow-right" iconPos="right" size="small" text className="p-0" onClick={() => onOpen(session.id)} />
        )}
      </div>
      {active && <ProgressBar value={progress} className="sim-progress" showValue={false} mode={session ? 'determinate' : 'indeterminate'} />}
      {status === SESSION_STATES.FAILED && session?.errorMessage && <small className="tone-text-danger">{session.errorMessage}</small>}
    </div>
  );
}
