import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { usePreferences } from '@/hooks/usePreferences';
import { useProvinceBoundaries } from '@/hooks/useProvinceBoundaries';
import { useToast } from '@/hooks/useToast';
import PageHeader from '@/components/ui/PageHeader';
import PageLoader from '@/components/ui/PageLoader';
import UnderlineTabs from '@/components/ui/UnderlineTabs';
import ProfileTab from '@/pages/account/components/ProfileTab';
import PasswordTab from '@/pages/account/components/PasswordTab';
import PreferencesTab from '@/pages/account/components/PreferencesTab';
import './account.css';

const TITLES = { profile: 'Thông tin cá nhân', password: 'Đổi mật khẩu', preferences: 'Tùy chọn & Thông báo' };

const TABS = [
  { key: 'profile', label: 'Thông tin chung' },
  { key: 'password', label: 'Đổi mật khẩu' },
  { key: 'preferences', label: 'Tùy chọn & Thông báo' },
];

/** Quản lý tài khoản và cài đặt cá nhân (Module 6). */
export default function AccountPage() {
  const { user, updateProfile, changePassword } = useAuth();
  const { prefs, updatePrefs } = usePreferences();
  const { provinces, loading } = useProvinceBoundaries();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.key === params.get('tab')) ? params.get('tab') : 'profile';

  return (
    <div className="page">
      <PageHeader title={TITLES[tab]} subtitle="Quản lý hồ sơ, cài đặt bảo mật và tùy chọn hệ thống của bạn." />
      <UnderlineTabs tabs={TABS} value={tab} onChange={(k) => setParams({ tab: k })} />
      {tab === 'profile' && <ProfileTab key={user.id} user={user} updateProfile={updateProfile} toast={toast} />}
      {tab === 'password' && <PasswordTab user={user} changePassword={changePassword} toast={toast} />}
      {tab === 'preferences' &&
        (loading ? <PageLoader /> : <PreferencesTab user={user} prefs={prefs} updatePrefs={updatePrefs} provinces={provinces} toast={toast} />)}
    </div>
  );
}
