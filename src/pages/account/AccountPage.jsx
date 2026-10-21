import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/useAuth';
import { usePreferences } from '@/hooks/usePreferences';
import { useProvinceBoundaries } from '@/hooks/useProvinceBoundaries';
import { useToast } from '@/hooks/useToast';
import { QUERY_PARAMS } from '@/constants/routes';
import PageHeader from '@/components/ui/PageHeader';
import PageLoader from '@/components/ui/PageLoader';
import UnderlineTabs from '@/components/ui/UnderlineTabs';
import ProfileTab from './components/ProfileTab';
import PasswordTab from './components/PasswordTab';
import PreferencesTab from './components/PreferencesTab';
import ActivityTab from './components/ActivityTab';
import './AccountPage.css';

const TAB_KEYS = ['profile', 'password', 'preferences', 'activity'];

/** Quản lý tài khoản và cài đặt cá nhân (Module 6). */
export default function AccountPage() {
  const { t } = useTranslation('account');
  const { user, updateProfile, changePassword } = useAuth();
  const { prefs, updatePrefs } = usePreferences();
  const { provinces, loading } = useProvinceBoundaries();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const tab = TAB_KEYS.includes(params.get(QUERY_PARAMS.TAB)) ? params.get(QUERY_PARAMS.TAB) : 'profile';
  const tabs = TAB_KEYS.map((key) => ({ key, label: t(`tabs.${key}`) }));

  return (
    <div className="page">
      <PageHeader title={t(`titles.${tab}`)} subtitle={t('subtitle')} />
      <UnderlineTabs tabs={tabs} value={tab} onChange={(k) => setParams({ [QUERY_PARAMS.TAB]: k })} />
      {tab === 'profile' && <ProfileTab key={user.id} user={user} updateProfile={updateProfile} toast={toast} />}
      {tab === 'password' && <PasswordTab user={user} changePassword={changePassword} toast={toast} />}
      {tab === 'preferences' &&
        (loading ? <PageLoader /> : <PreferencesTab user={user} prefs={prefs} updatePrefs={updatePrefs} provinces={provinces} toast={toast} />)}
      {tab === 'activity' && <ActivityTab key={user.id} />}
    </div>
  );
}
