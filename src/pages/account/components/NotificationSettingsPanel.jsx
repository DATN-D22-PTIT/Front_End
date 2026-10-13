import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import { InputSwitch } from 'primereact/inputswitch';
import { RadioButton } from 'primereact/radiobutton';
import { SelectButton } from 'primereact/selectbutton';
import { Message } from 'primereact/message';
import { ProgressSpinner } from 'primereact/progressspinner';
import { useNotifications } from '@/hooks/useNotifications';
import { usePreferences } from '@/hooks/usePreferences';
import {
  DAILY_SUMMARY_TIME,
  NOTIFICATION_SCOPE,
  NOTIFICATION_SCOPES,
  NOTIFICATION_SETTING_TYPES,
  NOTIFICATION_SEVERITIES,
} from '@/constants/notifications';
import { getErrorMessage } from '@/utils/apiError';
import { notificationIcon, severityTone } from '@/utils/notifications';
import { sameSettings, toSettingsPayload, validateNotificationSettings } from '../utils/notificationSettings';
import QuietHoursField from './QuietHoursField';

const ENABLED_ID = 'notif-settings-enabled';
const SCOPE_LABEL_ID = 'notif-settings-scope';

/**
 * Cài đặt thông báo theo tài khoản (UC6.5, GET / PUT /notifications/settings): bật / tắt tổng, từng loại, phạm vi địa
 * điểm, mức tối thiểu, giờ yên lặng. Bản nháp + "Khôi phục" / "Lưu" riêng (không thuộc tùy chọn lưu ở trình duyệt).
 * Chưa tải được cài đặt thì không hiện form (tránh ghi đè cài đặt thật bằng mặc định).
 * Vị trí mặc định (phạm vi "Chỉ vị trí mặc định", bản tin sáng) là vị trí mặc định của trình duyệt ở thẻ Tùy chọn cá nhân,
 * NotificationContext gửi kèm khi lưu (defaultRegionCode); chưa có thì hiện lời nhắc chọn.
 */
export default function NotificationSettingsPanel({ toast }) {
  const { t } = useTranslation('account');
  const { settings, savingSettings, loadSettings, saveSettings } = useNotifications();
  const { prefs } = usePreferences();
  const defaultRegion = prefs.defaultRegion?.code ? prefs.defaultRegion : null;
  const [draft, setDraft] = useState(null); // null: chưa sửa, hiện cài đặt đã lưu
  const saved = settings.data;
  const value = draft ?? saved;
  const check = useMemo(() => (value ? validateNotificationSettings(value) : { quietHours: null, valid: false }), [value]);
  const dirty = Boolean(draft && saved && !sameSettings(draft, saved));
  const off = Boolean(value && !value.enabled);

  useEffect(() => {
    loadSettings({ force: true });
  }, [loadSettings]);

  const set = (patch) => setDraft({ ...value, ...patch });

  const levelOptions = NOTIFICATION_SEVERITIES.map((level) => ({
    value: level,
    label: t(`notifications:severity.${level}`),
    tone: severityTone(level),
  }));

  const save = async () => {
    if (!check.valid || !saved) return;
    try {
      await saveSettings(toSettingsPayload(value, saved));
      setDraft(null);
      toast.success(t('preferences.notifications.saved'));
    } catch (err) {
      toast.error(getErrorMessage(err, t('preferences.notifications.saveError')));
    }
  };

  let body;
  if (!value && settings.error) {
    body = (
      <div className="row gap-10 flex-wrap">
        <Message severity="warn" text={t('preferences.notifications.loadError')} className="flex-1" />
        <Button label={t('common:actions.retry')} icon="pi pi-refresh" size="small" text onClick={() => loadSettings({ force: true })} />
      </div>
    );
  } else if (!value) {
    body = (
      <div className="row gap-10 faint" role="status">
        <ProgressSpinner className="notif-settings-spinner" strokeWidth="5" />
        {t('preferences.notifications.loading')}
      </div>
    );
  } else {
    body = (
      <>
        <div className="notif-settings__row notif-settings__row--master">
          <div className="notif-settings__row-text">
            <label htmlFor={ENABLED_ID} className="notif-settings__row-title">
              {t('preferences.notifications.enabled.title')}
            </label>
            <span className="notif-settings__row-desc">{t('preferences.notifications.enabled.desc')}</span>
          </div>
          <InputSwitch inputId={ENABLED_ID} checked={value.enabled} onChange={(e) => set({ enabled: e.value })} />
        </div>

        <div className={`notif-settings__deps ${off ? 'is-off' : ''}`}>
          <div className="notif-settings__group">
            <span className="field-label">{t('preferences.notifications.typesTitle')}</span>
            {NOTIFICATION_SETTING_TYPES.map((type) => (
              <div key={type} className="notif-settings__row">
                <i className={`${notificationIcon(type)} notif-settings__type-icon`} aria-hidden="true" />
                <div className="notif-settings__row-text">
                  <label htmlFor={`notif-type-${type}`} className="notif-settings__row-title">
                    {t(`preferences.notifications.types.${type}.title`, { time: DAILY_SUMMARY_TIME })}
                  </label>
                  <span className="notif-settings__row-desc">{t(`preferences.notifications.types.${type}.desc`)}</span>
                </div>
                <InputSwitch
                  inputId={`notif-type-${type}`}
                  checked={Boolean(value.types[type])}
                  disabled={off}
                  onChange={(e) => set({ types: { ...value.types, [type]: e.value } })}
                />
              </div>
            ))}
          </div>

          <div className="field">
            <span className="field-label" id={SCOPE_LABEL_ID}>
              {t('preferences.notifications.scope.title')}
            </span>
            <div className="notif-settings__options" role="radiogroup" aria-labelledby={SCOPE_LABEL_ID}>
              {NOTIFICATION_SCOPES.map((scope) => (
                <div key={scope} className="notif-settings__option">
                  <RadioButton
                    inputId={`notif-scope-${scope}`}
                    name="notif-scope"
                    value={scope}
                    checked={value.scope === scope}
                    disabled={off}
                    onChange={(e) => set({ scope: e.value })}
                  />
                  <label htmlFor={`notif-scope-${scope}`}>{t(`preferences.notifications.scope.${scope}`)}</label>
                  {scope === NOTIFICATION_SCOPE.DEFAULT && defaultRegion && (
                    <span className="notif-settings__option-meta">
                      <i className="pi pi-map-marker" aria-hidden="true" />
                      {defaultRegion.name}
                    </span>
                  )}
                </div>
              ))}
            </div>
            <small className="faint">{t('preferences.notifications.scope.hint')}</small>
            {!defaultRegion && (
              <small className="notif-settings__note" role="note">
                <i className="pi pi-info-circle" aria-hidden="true" />
                {t('preferences.notifications.scope.noDefault')}
              </small>
            )}
          </div>

          <div className="field">
            <span className="field-label">{t('preferences.notifications.minLevel.title')}</span>
            <SelectButton
              value={value.minLevel}
              options={levelOptions}
              optionLabel="label"
              optionValue="value"
              disabled={off}
              className="notif-level-select"
              onChange={(e) => e.value && set({ minLevel: e.value })}
              itemTemplate={(o) => (
                <span className="row gap-6px">
                  <span className={`notif-level-dot notif-level-dot--${o.tone}`} aria-hidden="true" />
                  {o.label}
                </span>
              )}
            />
            <small className="faint">
              {t('preferences.notifications.minLevel.hint', { level: t(`notifications:severity.${value.minLevel}`) })}
            </small>
          </div>

          <QuietHoursField
            value={value.quietHours}
            disabled={off}
            error={check.quietHours}
            onChange={(patch) => set({ quietHours: { ...value.quietHours, ...patch } })}
          />
        </div>
      </>
    );
  }

  return (
    <div className="panel notif-settings">
      <div className="panel__header">
        <h3 className="panel__title">
          <i className="pi pi-bell mr-2 faint" />
          {t('preferences.notifications.title')}
        </h3>
      </div>
      <div className="panel__body stack gap-16">{body}</div>
      {value && (
        <div className="panel__footer">
          <Button label={t('common:actions.reset')} text disabled={!dirty || savingSettings} onClick={() => setDraft(null)} />
          <Button
            label={t('preferences.notifications.save')}
            icon="pi pi-check"
            loading={savingSettings}
            disabled={!dirty || !check.valid || savingSettings}
            onClick={save}
          />
        </div>
      )}
    </div>
  );
}
