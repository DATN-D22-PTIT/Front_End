import { useTranslation } from 'react-i18next';
import { InputSwitch } from 'primereact/inputswitch';
import { fieldErrorText } from '@/utils/validators';

const SWITCH_ID = 'notif-quiet-enabled';

/**
 * Giờ yên lặng của cài đặt thông báo: công tắc + 2 ô giờ (HH:mm, khung qua nửa đêm hợp lệ).
 * @param value { enabled, start, end }
 * @param error lỗi { key, options } của validateNotificationSettings, dịch lúc render
 */
export default function QuietHoursField({ value, disabled, error, onChange }) {
  const { t } = useTranslation('account');
  const timesDisabled = disabled || !value.enabled;
  const timeClass = `p-inputtext p-component notif-quiet-time ${error ? 'p-invalid' : ''}`;

  return (
    <div className="notif-settings__quiet">
      <div className="notif-settings__row">
        <div className="notif-settings__row-text">
          <label htmlFor={SWITCH_ID} className="notif-settings__row-title">
            {t('preferences.notifications.quiet.title')}
          </label>
          <span className="notif-settings__row-desc">{t('preferences.notifications.quiet.desc')}</span>
        </div>
        <InputSwitch inputId={SWITCH_ID} checked={value.enabled} disabled={disabled} onChange={(e) => onChange({ enabled: e.value })} />
      </div>
      <div className="notif-quiet-range">
        <span className="notif-quiet-range__label">{t('preferences.notifications.quiet.from')}</span>
        <input
          type="time"
          className={timeClass}
          value={value.start}
          disabled={timesDisabled}
          aria-label={t('preferences.notifications.quiet.start')}
          aria-invalid={Boolean(error)}
          onChange={(e) => onChange({ start: e.target.value })}
        />
        <span className="notif-quiet-range__label">{t('preferences.notifications.quiet.to')}</span>
        <input
          type="time"
          className={timeClass}
          value={value.end}
          disabled={timesDisabled}
          aria-label={t('preferences.notifications.quiet.end')}
          aria-invalid={Boolean(error)}
          onChange={(e) => onChange({ end: e.target.value })}
        />
      </div>
      {error && !timesDisabled && <small className="p-error">{fieldErrorText(error, t)}</small>}
    </div>
  );
}
