/** labelKey: khóa dịch tên pha bầu trời (namespace theme). */
export const PHASE_INFO = {
  dawn: { labelKey: 'theme:phases.dawn', icon: 'pi pi-sun' },
  day: { labelKey: 'theme:phases.day', icon: 'pi pi-sun' },
  sunset: { labelKey: 'theme:phases.sunset', icon: 'pi pi-sun' },
  dusk: { labelKey: 'theme:phases.dusk', icon: 'pi pi-moon' },
  night: { labelKey: 'theme:phases.night', icon: 'pi pi-moon' },
};

/** Các pha bầu trời hợp lệ (vd. cho tham số xem trước ?sky=). */
export const SKY_PHASES = Object.keys(PHASE_INFO);

/** Pha tối dùng theme tối khi ở chế độ tự động. */
export const DARK_PHASES = ['night', 'dusk'];

/** Chế độ giao diện. labelKey: khóa dịch (namespace theme), dịch khi hiển thị: t(m.labelKey). */
export const THEME_MODES = [
  { value: 'auto', labelKey: 'theme:modes.auto', shortLabelKey: 'theme:modes.autoShort', icon: 'pi pi-clock' },
  { value: 'light', labelKey: 'theme:modes.light', icon: 'pi pi-sun' },
  { value: 'dark', labelKey: 'theme:modes.dark', icon: 'pi pi-moon' },
];
