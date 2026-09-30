import { useState } from 'react';
import { Dropdown } from 'primereact/dropdown';
import { SelectButton } from 'primereact/selectbutton';
import { InputSwitch } from 'primereact/inputswitch';
import { Checkbox } from 'primereact/checkbox';
import { Button } from 'primereact/button';
import { useTheme } from '@/hooks/useTheme';
import { THEME_MODES } from '@/context/ThemeContext';

const TEMP_UNITS = [
  { label: '°C', value: 'C' },
  { label: '°F', value: 'F' },
];
const WIND_UNITS = [
  { label: 'km/h', value: 'kmh' },
  { label: 'm/s', value: 'ms' },
];
const LANGUAGES = [
  { label: 'Tiếng Việt', value: 'vi' },
  { label: 'English (sắp có)', value: 'en', disabled: true },
];
const NOTIFY_ITEMS = [
  { key: 'severeWeather', title: 'Cảnh báo thời tiết bất thường', desc: 'Bão, lũ, nắng nóng, mưa lớn tại vị trí mặc định.' },
  { key: 'simulationDone', title: 'Hoàn tất mô phỏng', desc: 'Nhận thông báo khi kịch bản what-if chạy xong.' },
  { key: 'systemUpdate', title: 'Cập nhật dữ liệu hệ thống', desc: 'Thông báo về bảo trì, cập nhật model AI.' },
];
const CHANNELS = [
  { key: 'inApp', label: 'Trong ứng dụng' },
  { key: 'email', label: 'Email' },
  { key: 'sms', label: 'SMS' },
];

/** Tùy chọn cá nhân và cấu hình thông báo (UC6.4, UC6.5). */
export default function PreferencesTab({ user, prefs, updatePrefs, provinces, toast }) {
  const { mode, setMode } = useTheme();
  const [draft, setDraft] = useState(prefs);
  const dirty = JSON.stringify(draft) !== JSON.stringify(prefs);

  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));
  const setRegion = (code) => {
    const p = provinces.find((x) => x.code === code);
    set({ defaultRegion: { code: p.code, name: p.name, lat: p.lat, lon: p.lon } });
  };

  const save = () => {
    updatePrefs(draft);
    toast.success('Đã lưu tùy chọn');
  };

  return (
    <>
      <div className="account-grid account-grid--even">
        <div className="panel">
          <div className="panel__header">
            <h3 className="panel__title">
              <i className="pi pi-sliders-h mr-2 faint" />
              Tùy chọn cá nhân
            </h3>
          </div>
          <div className="panel__body stack gap-16">
            <div className="field">
              <label htmlFor="pref-region">Vị trí mặc định</label>
              <Dropdown inputId="pref-region" value={draft.defaultRegion.code} options={provinces} optionLabel="name" optionValue="code" filter onChange={(e) => setRegion(e.value)} />
              <small className="faint">Dùng cho trang Dự báo và màu giao diện theo giờ mặt trời mọc/lặn tại đây.</small>
            </div>
            <div className="row gap-16" style={{ flexWrap: 'wrap' }}>
              <div className="field">
                <span className="field-label">Đơn vị nhiệt độ</span>
                <SelectButton value={draft.tempUnit} options={TEMP_UNITS} onChange={(e) => e.value && set({ tempUnit: e.value })} />
              </div>
              <div className="field">
                <span className="field-label">Đơn vị tốc độ gió</span>
                <SelectButton value={draft.windUnit} options={WIND_UNITS} onChange={(e) => e.value && set({ windUnit: e.value })} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="pref-lang">Ngôn ngữ giao diện</label>
              <Dropdown inputId="pref-lang" value={draft.language} options={LANGUAGES} optionDisabled="disabled" onChange={(e) => set({ language: e.value })} />
            </div>
            <div className="field">
              <span className="field-label">Giao diện</span>
              <SelectButton
                value={mode}
                options={THEME_MODES}
                optionLabel="label"
                optionValue="value"
                onChange={(e) => e.value && setMode(e.value)}
                itemTemplate={(o) => (
                  <span className="row gap-6px">
                    <i className={o.icon} />
                    {o.value === 'auto' ? 'Theo mặt trời' : o.label}
                  </span>
                )}
              />
              <small className="faint">Áp dụng ngay, không cần bấm lưu.</small>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel__header">
            <h3 className="panel__title">
              <i className="pi pi-bell mr-2 faint" />
              Cấu hình thông báo
            </h3>
          </div>
          <div className="panel__body stack gap-16">
            {NOTIFY_ITEMS.map((n) => (
              <div key={n.key} className="notify-row">
                <div className="stack">
                  <b>{n.title}</b>
                  <span className="faint" style={{ fontSize: 12.5 }}>{n.desc}</span>
                </div>
                <InputSwitch checked={draft.notify[n.key]} onChange={(e) => set({ notify: { ...draft.notify, [n.key]: e.value } })} aria-label={n.title} />
              </div>
            ))}

            <div className="field">
              <span className="field-label">Kênh nhận thông báo</span>
              <div className="row gap-20" style={{ flexWrap: 'wrap' }}>
                {CHANNELS.map((c) => {
                  const disabled = c.key === 'sms' && !user.phone;
                  return (
                    <label key={c.key} className="row gap-6px" style={{ cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.55 : 1 }}>
                      <Checkbox checked={draft.channels[c.key]} disabled={disabled} onChange={(e) => set({ channels: { ...draft.channels, [c.key]: e.checked } })} />
                      {c.label}
                    </label>
                  );
                })}
              </div>
              {!user.phone && <small className="faint">Thêm số điện thoại ở tab Thông tin cá nhân để nhận SMS.</small>}
            </div>
          </div>
        </div>
      </div>

      <div className="row gap-10 mt-4" style={{ justifyContent: 'flex-end' }}>
        <Button label="Khôi phục" text disabled={!dirty} onClick={() => setDraft(prefs)} />
        <Button label="Lưu thay đổi" icon="pi pi-check" disabled={!dirty} onClick={save} />
      </div>
    </>
  );
}
