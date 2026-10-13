import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { InputSwitch } from 'primereact/inputswitch';
import { Button } from 'primereact/button';
import { useNotifications } from '@/hooks/useNotifications';
import { useToast } from '@/hooks/useToast';
import { getErrorMessage } from '@/utils/apiError';

const SWITCH_ID = 'notif-bell-receive';

/**
 * Công tắc nhanh "Nhận thông báo" trong bảng của chuông: tắt = PUT /notifications/settings với enabled=false (giữ các
 * cài đặt khác), vừa tắt thì hiện "Hoàn tác"; đang tắt từ trước thì hiện "Bật lại".
 */
export default function NotificationMuteSwitch() {
  const { t } = useTranslation('notifications');
  const toast = useToast();
  const { settings, savingSettings, loadSettings, setNotificationsEnabled } = useNotifications();
  const [justMuted, setJustMuted] = useState(false);
  const on = settings.data?.enabled ?? true;

  const change = async (enabled) => {
    try {
      await setNotificationsEnabled(enabled);
      setJustMuted(!enabled);
    } catch (err) {
      toast.error(getErrorMessage(err, t('errors.settingsSave')));
    }
  };

  return (
    <div className={`notif-mute ${on ? '' : 'is-off'}`}>
      <div className="notif-mute__row">
        <i className={on ? 'pi pi-bell' : 'pi pi-bell-slash'} aria-hidden="true" />
        <label htmlFor={SWITCH_ID} className="notif-mute__label">
          {t('receive')}
        </label>
        <InputSwitch
          inputId={SWITCH_ID}
          checked={on}
          disabled={!settings.data || savingSettings}
          onChange={(e) => change(e.value)}
        />
      </div>
      {settings.error && !settings.data && (
        <div className="notif-mute__note" role="alert">
          <span>{t('errors.settingsLoad')}</span>
          <Button label={t('common:actions.retry')} link size="small" onClick={() => loadSettings({ force: true })} />
        </div>
      )}
      {!on && (
        <div className="notif-mute__note" role="status">
          <span>{t(justMuted ? 'mute.justOff' : 'mute.off')}</span>
          <Button label={t(justMuted ? 'mute.undo' : 'mute.turnOn')} link size="small" disabled={savingSettings} onClick={() => change(true)} />
        </div>
      )}
    </div>
  );
}
