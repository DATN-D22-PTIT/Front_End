import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from 'primereact/confirmdialog';
import { adminApi } from '@/services/adminApi';
import { QUERY_PARAMS } from '@/constants/routes';
import PageHeader from '@/components/ui/PageHeader';
import UnderlineTabs from '@/components/ui/UnderlineTabs';
import { ADMIN_TABS } from './constants/admin';
import { useAdminQuery } from './hooks/useAdminQuery';
import { accessErrorKind } from './utils/adminError';
import AdminErrorState from './components/common/AdminErrorState';
import AdminStats from './components/common/AdminStats';
import UsersTab from './components/users/UsersTab';
import RolesTab from './components/roles/RolesTab';
import AuditTab from './components/audit/AuditTab';
import BroadcastTab from './components/broadcast/BroadcastTab';
import './AdminPage.css';

const fetchStats = (_params, options) => adminApi.stats(options);

/**
 * Quản trị hệ thống (UC6.3, UC6.6), chỉ Quản trị viên (RequireAccess + backend trả 401 error.forbidden): thẻ thống kê, người dùng,
 * vai trò & quyền, nhật ký thao tác, thông báo hệ thống. Thẻ đang mở nằm trên URL (?tab=).
 */
export default function AdminPage() {
  const { t } = useTranslation('admin');
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get(QUERY_PARAMS.TAB);
  const tab = ADMIN_TABS.includes(tabParam) ? tabParam : ADMIN_TABS[0];
  // Nhật ký lọc theo một người dùng (mở từ thẻ Người dùng): { id, fullName }.
  const [auditUser, setAuditUser] = useState(null);
  const stats = useAdminQuery(fetchStats);

  const setTab = (key) => setSearchParams(key === ADMIN_TABS[0] ? {} : { [QUERY_PARAMS.TAB]: key }, { replace: true });
  const showAudit = (user) => {
    setAuditUser(user ? { id: user.id, fullName: user.fullName } : null);
    setTab('audit');
  };
  const tabs = ADMIN_TABS.map((key) => ({ key, label: t(`tabs.${key}`) }));

  // Không đủ quyền / hết phiên: mọi API quản trị đều bị từ chối, chỉ hiện thông báo lỗi quyền.
  if (accessErrorKind(stats.error)) {
    return (
      <div className="page">
        <PageHeader title={t('titles.users')} subtitle={t('page.subtitle')} />
        <AdminErrorState error={stats.error} onRetry={stats.reload} />
      </div>
    );
  }

  return (
    <div className="page">
      <ConfirmDialog />
      <PageHeader title={t(`titles.${tab}`)} subtitle={t('page.subtitle')} />
      <AdminStats stats={stats} />
      <UnderlineTabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'users' && <UsersTab onChanged={stats.reload} onShowAudit={showAudit} />}
      {tab === 'roles' && <RolesTab />}
      {tab === 'audit' && <AuditTab user={auditUser} onClearUser={() => setAuditUser(null)} />}
      {tab === 'broadcast' && <BroadcastTab />}
    </div>
  );
}
