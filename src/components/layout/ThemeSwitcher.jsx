import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { OverlayPanel } from 'primereact/overlaypanel';
import { useTheme } from '@/hooks/useTheme';
import { PHASE_INFO, THEME_MODES } from '@/constants/theme';
import { formatTime } from '@/utils/format';

const PHASE_ORDER = ['dawn', 'day', 'sunset', 'dusk', 'night'];

/** Nút chọn giao diện: tự động theo mặt trời / sáng / tối, kèm giờ mọc - lặn. */
export default function ThemeSwitcher() {
  const { t } = useTranslation('theme');
  const { mode, setMode, phase, phaseInfo, sunrise, sunset, locationName, isPreview } = useTheme();
  const panelRef = useRef(null);
  const current = THEME_MODES.find((m) => m.value === mode);

  return (
    <>
      <button
        type="button"
        className="sky-chip"
        onClick={(e) => panelRef.current.toggle(e)}
        aria-label={t('panel.choose')}
        title={t('panel.chooseHint')}
      >
        <span className="sky-chip__dot">
          <i className={mode === 'auto' ? phaseInfo.icon : current.icon} />
        </span>
        <span className="hidden sm:inline">{t(mode === 'auto' ? phaseInfo.labelKey : current.labelKey)}</span>
        <i className="pi pi-angle-down text-11 sky-chip__caret" />
      </button>

      <OverlayPanel ref={panelRef} className="theme-panel">
        <div className="theme-panel__title">{t('panel.title')}</div>
        <div className="stack gap-6px">
          {THEME_MODES.map((m) => (
            <button
              key={m.value}
              type="button"
              className={`theme-option ${mode === m.value ? 'active' : ''}`}
              onClick={() => setMode(m.value)}
            >
              <i className={m.icon} />
              <span>{t(m.labelKey)}</span>
              {mode === m.value && <i className="pi pi-check ml-auto" />}
            </button>
          ))}
        </div>

        <div className="theme-panel__sun">
          <div className="faint text-12">
            {t('panel.sunAt', { name: locationName })}
          </div>
          <div className="row gap-16 mt-2">
            <span className="row gap-6px">
              <i className="pi pi-arrow-up sun-rise-icon" /> {t('panel.sunrise')} <b className="tabular">{formatTime(sunrise)}</b>
            </span>
            <span className="row gap-6px">
              <i className="pi pi-arrow-down sun-set-icon" /> {t('panel.sunset')} <b className="tabular">{formatTime(sunset)}</b>
            </span>
          </div>
          <div className="phase-strip">
            {PHASE_ORDER.map((p) => (
              <span key={p} className={`phase-strip__item ${p === phase ? 'active' : ''}`} data-phase={p}>
                {t(PHASE_INFO[p].labelKey)}
              </span>
            ))}
          </div>
          {isPreview && <div className="faint mt-2 text-12">{t('panel.preview')}</div>}
        </div>
      </OverlayPanel>
    </>
  );
}
