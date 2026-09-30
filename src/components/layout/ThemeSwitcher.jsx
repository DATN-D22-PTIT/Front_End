import { useRef } from 'react';
import { OverlayPanel } from 'primereact/overlaypanel';
import { useTheme } from '@/hooks/useTheme';
import { THEME_MODES } from '@/context/ThemeContext';
import { PHASE_INFO } from '@/utils/sun';
import { formatTime } from '@/utils/format';

const PHASE_ORDER = ['dawn', 'day', 'sunset', 'dusk', 'night'];

/** Nút chọn giao diện: tự động theo mặt trời / sáng / tối, kèm giờ mọc - lặn. */
export default function ThemeSwitcher() {
  const { mode, setMode, phase, phaseInfo, sunrise, sunset, locationName, isPreview } = useTheme();
  const panelRef = useRef(null);
  const current = THEME_MODES.find((m) => m.value === mode);

  return (
    <>
      <button
        type="button"
        className="sky-chip"
        onClick={(e) => panelRef.current.toggle(e)}
        aria-label="Chọn giao diện"
        title="Chọn giao diện sáng / tối"
      >
        <span className="sky-chip__dot">
          <i className={mode === 'auto' ? phaseInfo.icon : current.icon} />
        </span>
        <span className="hidden sm:inline">{mode === 'auto' ? phaseInfo.label : current.label}</span>
        <i className="pi pi-angle-down" style={{ fontSize: 11 }} />
      </button>

      <OverlayPanel ref={panelRef} className="theme-panel">
        <div className="theme-panel__title">Giao diện</div>
        <div className="stack gap-6px">
          {THEME_MODES.map((m) => (
            <button
              key={m.value}
              type="button"
              className={`theme-option ${mode === m.value ? 'active' : ''}`}
              onClick={() => setMode(m.value)}
            >
              <i className={m.icon} />
              <span>{m.label}</span>
              {mode === m.value && <i className="pi pi-check ml-auto" />}
            </button>
          ))}
        </div>

        <div className="theme-panel__sun">
          <div className="faint" style={{ fontSize: 12 }}>
            Mặt trời tại {locationName} hôm nay
          </div>
          <div className="row gap-16 mt-2">
            <span className="row gap-6px">
              <i className="pi pi-arrow-up" style={{ color: '#f59e0b' }} /> Mọc <b className="tabular">{formatTime(sunrise)}</b>
            </span>
            <span className="row gap-6px">
              <i className="pi pi-arrow-down" style={{ color: '#ec4899' }} /> Lặn <b className="tabular">{formatTime(sunset)}</b>
            </span>
          </div>
          <div className="phase-strip">
            {PHASE_ORDER.map((p) => (
              <span key={p} className={`phase-strip__item ${p === phase ? 'active' : ''}`} data-phase={p}>
                {PHASE_INFO[p].label}
              </span>
            ))}
          </div>
          {isPreview && <div className="faint mt-2" style={{ fontSize: 12 }}>Đang xem trước pha qua tham số ?sky=</div>}
        </div>
      </OverlayPanel>
    </>
  );
}
