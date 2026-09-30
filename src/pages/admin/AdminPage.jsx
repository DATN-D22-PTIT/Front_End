import { useCallback, useState } from 'react';
import { ConfirmDialog } from 'primereact/confirmdialog';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { AUDIT_LOGS } from '@/mocks/systemData';
import { primaryRole } from '@/constants/navigation';
import PageHeader from '@/components/ui/PageHeader';
import UnderlineTabs from '@/components/ui/UnderlineTabs';
import UsersTab from '@/pages/admin/components/UsersTab';
import RolesTab from '@/pages/admin/components/RolesTab';
import AuditTab from '@/pages/admin/components/AuditTab';
import './admin.css';

const TABS = [
  { key: 'users', label: 'Danh sách người dùng' },
  { key: 'roles', label: 'Vai trò & Quyền' },
  { key: 'audit', label: 'Lịch sử thao tác' },
];
const TITLES = { users: 'Quản lý người dùng', roles: 'Vai trò & Quyền', audit: 'Lịch sử thao tác hệ thống' };

const pad = (n) => String(n).padStart(2, '0');
const nowText = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** Quản trị hệ thống (UC6.3, UC6.6). Dữ liệu giả lập. */
export default function AdminPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState('users');
  const [logs, setLogs] = useState(AUDIT_LOGS);

  // Thao tác quản trị trên trang được ghi vào nhật ký để minh họa UC6.6.
  const onAudit = useCallback(
    (action, target) =>
      setLogs((xs) => [
        { id: Date.now(), at: nowText(), user: user.fullName, role: primaryRole(user.roles), action, target, result: 'SUCCESS', ip: '127.0.0.1' },
        ...xs,
      ]),
    [user],
  );

  return (
    <div className="page">
      <ConfirmDialog />
      <PageHeader title={TITLES[tab]} subtitle="Quản lý tài khoản, phân quyền và theo dõi thao tác trên hệ thống." />
      <UnderlineTabs tabs={TABS} value={tab} onChange={setTab} />
      {tab === 'users' && <UsersTab toast={toast} onAudit={onAudit} />}
      {tab === 'roles' && <RolesTab />}
      {tab === 'audit' && <AuditTab logs={logs} />}
    </div>
  );
}
