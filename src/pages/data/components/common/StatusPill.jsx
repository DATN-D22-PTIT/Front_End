import { useTranslation } from 'react-i18next';
import Pill from '@/components/ui/Pill';

/**
 * Nhãn trạng thái theo bảng mã (vd. INGESTION_STATUS, MODEL_STATUS của constants/data): { CODE: { labelKey, tone } };
 * mã lạ hiện nguyên mã, tông trung tính.
 */
export default function StatusPill({ map, status, icon }) {
  const { t } = useTranslation();
  const entry = map[status];
  if (!status) return <span className="faint">-</span>;
  return (
    <Pill tone={entry?.tone || 'neutral'} icon={icon}>
      {entry ? t(entry.labelKey) : status}
    </Pill>
  );
}
