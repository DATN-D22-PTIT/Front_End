import { useTranslation } from 'react-i18next';
import { ROLES, roleLabelKey } from '@/constants/navigation';
import Pill from '@/components/ui/Pill';
import { ROLE_TONE } from '../../constants/admin';

const order = (r) => (ROLES.includes(r) ? ROLES.indexOf(r) : ROLES.length);

/** Các vai trò của một người dùng (cao nhất trước), mỗi vai trò một nhãn màu. */
export default function UserRoles({ roles }) {
  const { t } = useTranslation();
  const list = [...(roles || [])].sort((a, b) => order(b) - order(a));
  if (!list.length) return <span className="faint">-</span>;
  return (
    <span className="admin-roles">
      {list.map((r) => (
        <Pill key={r} tone={ROLE_TONE[r] || 'neutral'} plain>
          {t(roleLabelKey(r), { defaultValue: r })}
        </Pill>
      ))}
    </span>
  );
}
