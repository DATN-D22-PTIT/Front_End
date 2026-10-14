import { useTranslation } from 'react-i18next';
import Pill from '@/components/ui/Pill';
import { USER_STATUS } from '../../constants/admin';

/**
 * Nhãn trạng thái tài khoản (Hoạt động / Đã khóa); mã lạ hiện nguyên mã.
 * @param reason  lý do khóa (chỉ có khi LOCKED): hiện một dòng nhỏ dưới nhãn, đủ nội dung khi rê chuột
 */
export default function UserStatusPill({ status, reason }) {
  const { t } = useTranslation();
  const s = USER_STATUS[status];
  const pill = <Pill tone={s?.tone || 'neutral'}>{s ? t(s.labelKey) : status || '-'}</Pill>;
  if (!reason) return pill;
  return (
    <span className="stack gap-6px align-items-start min-w-0">
      {pill}
      <span className="faint text-12 admin-status__reason" title={reason}>
        {reason}
      </span>
    </span>
  );
}
