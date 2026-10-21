import { useTranslation } from 'react-i18next';
import Pill from '@/components/ui/Pill';
import { SESSION_STATES, SESSION_STATUS } from '@/constants/simulation';

/** Nhãn trạng thái phiên mô phỏng (QUEUED / RUNNING kèm % / COMPLETED / FAILED). */
export default function StatusPill({ status, progress }) {
  const { t } = useTranslation('simulation');
  const s = SESSION_STATUS[status];
  const running = status === SESSION_STATES.RUNNING && progress != null;
  return (
    <Pill tone={s?.tone || 'neutral'} icon={s?.icon}>
      {t(`status.${status}`, { defaultValue: status || '-' })}
      {running && <span className="tabular">{` · ${Math.round(progress)}%`}</span>}
    </Pill>
  );
}
