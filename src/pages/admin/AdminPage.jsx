import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from 'primereact/confirmdialog';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { AUDIT_LOGS } from '@/mocks/systemData';
import { primaryRole } from '@/constants/navigation';
import PageHeader from '@/components/ui/PageHeader';
import UnderlineTabs from '@/components/ui/UnderlineTabs';
import UsersTab from './components/UsersTab';
import RolesTab from './components/RolesTab';
import AuditTab from './components/AuditTab';
import './AdminPage.css';

const TAB_KEYS = ['users', 'roles', 'audit'];

/** Quản trị hệ thống (UC6.3, UC6.6). Dữ liệu giả lập. */
export default function AdminPage() {
  const { t } = useTranslation('admin');
  const { user } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState('users');
  const [logs, setLogs] = useState(AUDIT_LOGS);

  // Thao tác quản trị trên trang được ghi vào nhật ký để minh họa UC6.6.
  // entry: { target } (dữ liệu giữ nguyên) hoặc { targetKey, params } (dịch lúc hiển thị).
  const onAudit = useCallback(
    (action, entry) =>
      setLogs((xs) => [
        { id: Date.now(), at: new Date(), user: user.fullName, role: primaryRole(user.roles), action, ...entry, result: 'SUCCESS', ip: '127.0.0.1' },
        ...xs,
      ]),
    [user],
  );

  const tabs = TAB_KEYS.map((key) => ({ key, label: t(`tabs.${key}`) }));

  return (
    <div className="page">
      <ConfirmDialog />
      <PageHeader title={t(`titles.${tab}`)} subtitle={t('page.subtitle')} />
      <UnderlineTabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'users' && <UsersTab toast={toast} onAudit={onAudit} />}
      {tab === 'roles' && <RolesTab />}
      {tab === 'audit' && <AuditTab logs={logs} />}
    </div>
  );
}
