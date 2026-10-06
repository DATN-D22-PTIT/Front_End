import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dropdown } from 'primereact/dropdown';
import { SelectButton } from 'primereact/selectbutton';
import { InputSwitch } from 'primereact/inputswitch';
import { Checkbox } from 'primereact/checkbox';
import { Button } from 'primereact/button';
import { useTheme } from '@/hooks/useTheme';
import { useLanguage } from '@/hooks/useLanguage';
import { THEME_MODES } from '@/constants/theme';
import CommuteWindowsPanel from './CommuteWindowsPanel';

const TEMP_UNITS = [
  { label: '°C', value: 'C' },
  { label: '°F', value: 'F' },
];
const WIND_UNITS = [
  { label: 'km/h', value: 'kmh' },
  { label: 'm/s', value: 'ms' },
];
// Tiêu đề / mô tả: account:preferences.notify.<key>.title|desc
const NOTIFY_KEYS = ['severeWeather', 'simulationDone', 'systemUpdate'];
// Nhãn: account:preferences.channels.<key>
const CHANNEL_KEYS = ['inApp', 'email', 'sms'];

/** Tùy chọn cá nhân và cấu hình thông báo (UC6.4, UC6.5). */
export default function PreferencesTab({ user, prefs, updatePrefs, provinces, toast }) {
  const { t } = useTranslation('account');
  const { mode, setMode } = useTheme();
  const { language, languages, setLanguage } = useLanguage();
  const [draft, setDraft] = useState(prefs);
  const dirty = JSON.stringify(draft) !== JSON.stringify(prefs);
  // Nhãn đã dịch: SelectButton lấy optionLabel làm aria-label của từng nút (trình đọc màn hình), nút chỉ hiện nhãn ngắn.
  const themeOptions = THEME_MODES.map((m) => ({
    value: m.value,
    icon: m.icon,
    label: t(m.labelKey),
    shortLabel: t(m.shortLabelKey || m.labelKey),
  }));

  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));
  const setRegion = (code) => {
    const p = provinces.find((x) => x.code === code);
    set({ defaultRegion: { code: p.code, name: p.name, lat: p.lat, lon: p.lon } });
  };

  const save = () => {
    updatePrefs(draft);
    toast.success(t('preferences.saved'));
  };

  return (
    <>
      <div className="account-grid account-grid--even">
        <div className="panel">
          <div className="panel__header">
            <h3 className="panel__title">
              <i className="pi pi-sliders-h mr-2 faint" />
              {t('preferences.personalTitle')}
            </h3>
          </div>
          <div className="panel__body stack gap-16">
            <div className="field">
              <label htmlFor="pref-region">{t('preferences.defaultRegion')}</label>
              <Dropdown inputId="pref-region" value={draft.defaultRegion.code} options={provinces} optionLabel="name" optionValue="code" filter onChange={(e) => setRegion(e.value)} />
              <small className="faint">{t('preferences.defaultRegionHint')}</small>
            </div>
            <div className="row gap-16 flex-wrap">
              <div className="field">
                <span className="field-label">{t('preferences.tempUnit')}</span>
                <SelectButton value={draft.tempUnit} options={TEMP_UNITS} onChange={(e) => e.value && set({ tempUnit: e.value })} />
              </div>
              <div className="field">
                <span className="field-label">{t('preferences.windUnit')}</span>
                <SelectButton value={draft.windUnit} options={WIND_UNITS} onChange={(e) => e.value && set({ windUnit: e.value })} />
              </div>
            </div>
            <div className="field">
              <span className="field-label">{t('common:language.interface')}</span>
              {/* Ngôn ngữ áp dụng ngay (giống giao diện), không nằm trong bản nháp chờ lưu. */}
              <SelectButton
                value={language}
                options={languages}
                optionLabel="label"
                optionValue="code"
                onChange={(e) => e.value && setLanguage(e.value)}
                itemTemplate={(o) => <span lang={o.code}>{o.label}</span>}
              />
              <small className="faint">{t('common:language.hint')}</small>
            </div>
            <div className="field">
              <span className="field-label">{t('preferences.theme')}</span>
              <SelectButton
                value={mode}
                options={themeOptions}
                optionLabel="label"
                optionValue="value"
                onChange={(e) => e.value && setMode(e.value)}
                itemTemplate={(o) => (
                  <span className="row gap-6px">
                    <i className={o.icon} />
                    {o.shortLabel}
                  </span>
                )}
              />
              <small className="faint">{t('preferences.applyNow')}</small>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel__header">
            <h3 className="panel__title">
              <i className="pi pi-bell mr-2 faint" />
              {t('preferences.notifyTitle')}
            </h3>
          </div>
          <div className="panel__body stack gap-16">
            {NOTIFY_KEYS.map((key) => (
              <div key={key} className="notify-row">
                <div className="stack">
                  <b>{t(`preferences.notify.${key}.title`)}</b>
                  <span className="faint text-12-5">{t(`preferences.notify.${key}.desc`)}</span>
                </div>
                <InputSwitch checked={draft.notify[key]} onChange={(e) => set({ notify: { ...draft.notify, [key]: e.value } })} aria-label={t(`preferences.notify.${key}.title`)} />
              </div>
            ))}

            <div className="field">
              <span className="field-label">{t('preferences.channelsTitle')}</span>
              <div className="row gap-20 flex-wrap">
                {CHANNEL_KEYS.map((key) => {
                  const disabled = key === 'sms' && !user.phone;
                  return (
                    <label key={key} className={`row gap-6px pref-channel ${disabled ? 'is-disabled' : ''}`}>
                      <Checkbox checked={draft.channels[key]} disabled={disabled} onChange={(e) => set({ channels: { ...draft.channels, [key]: e.checked } })} />
                      {t(`preferences.channels.${key}`)}
                    </label>
                  );
                })}
              </div>
              {!user.phone && <small className="faint">{t('preferences.smsHint')}</small>}
            </div>
          </div>
        </div>
      </div>

      <div className="row gap-10 mt-4 justify-content-end">
        <Button label={t('common:actions.reset')} text disabled={!dirty} onClick={() => setDraft(prefs)} />
        <Button label={t('common:actions.saveChanges')} icon="pi pi-check" disabled={!dirty} onClick={save} />
      </div>

      {/* Giờ đi làm / tan làm: lưu theo tài khoản qua API, có nút lưu riêng. */}
      <CommuteWindowsPanel toast={toast} />
    </>
  );
}
