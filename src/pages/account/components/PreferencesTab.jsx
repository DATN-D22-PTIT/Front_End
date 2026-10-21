import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dropdown } from 'primereact/dropdown';
import { SelectButton } from 'primereact/selectbutton';
import { Button } from 'primereact/button';
import { useTheme } from '@/hooks/useTheme';
import { useLanguage } from '@/hooks/useLanguage';
import { THEME_MODES } from '@/constants/theme';
import { TEMP_UNITS, WIND_UNITS } from '@/constants/preferences';
import CommuteWindowsPanel from './CommuteWindowsPanel';
import NotificationSettingsPanel from './NotificationSettingsPanel';

/**
 * Tùy chọn cá nhân (UC6.4, nút lưu ở chân thẻ; ngôn ngữ và giao diện áp dụng ngay) - lưu ở trình duyệt và đồng bộ theo tài
 * khoản (PreferencesSync, lỗi thì báo toast); cài đặt thông báo (UC6.5, lưu theo tài khoản qua API, nút lưu riêng), giờ đi
 * làm / tan làm (lưu theo tài khoản, nút lưu riêng).
 */
export default function PreferencesTab({ prefs, updatePrefs, provinces, toast }) {
  const { t } = useTranslation('account');
  const { mode, setMode } = useTheme();
  const { language, languages, setLanguage } = useLanguage();
  const [draft, setDraft] = useState(prefs);
  const [shown, setShown] = useState(prefs);
  // Tùy chọn đổi từ nơi khác khi thẻ đang mở (vd. vừa tải xong tùy chọn của tài khoản): bản nháp chưa sửa thì theo giá trị mới.
  if (shown !== prefs) {
    setShown(prefs);
    if (JSON.stringify(draft) === JSON.stringify(shown)) setDraft(prefs);
  }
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
          <div className="panel__footer account-prefs__footer">
            <small className="faint account-prefs__sync">
              <i className="pi pi-cloud mr-1" />
              {t('preferences.syncHint')}
            </small>
            <Button label={t('common:actions.reset')} text disabled={!dirty} onClick={() => setDraft(prefs)} />
            <Button label={t('common:actions.saveChanges')} icon="pi pi-check" disabled={!dirty} onClick={save} />
          </div>
        </div>

        {/* Cài đặt thông báo: lưu theo tài khoản qua API, có nút lưu riêng. */}
        <NotificationSettingsPanel toast={toast} />
      </div>

      {/* Giờ đi làm / tan làm: lưu theo tài khoản qua API, có nút lưu riêng. */}
      <CommuteWindowsPanel toast={toast} />
    </>
  );
}
