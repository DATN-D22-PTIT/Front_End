import { createContext, useEffect, useMemo, useState } from 'react';
import { usePreferences } from '@/hooks/usePreferences';
import { DARK_PHASES, PHASE_INFO, skyPhase, sunTimes } from '@/utils/sun';

/**
 * Chế độ giao diện:
 *  auto  - theo vị trí mặt trời tại vị trí mặc định của người dùng
 *          (bình minh ửng vàng, ngày xanh, hoàng hôn hồng, chạng vạng tím, đêm tối)
 *  light - luôn sáng
 *  dark  - luôn tối
 *
 * Kết quả được gắn lên <html data-theme="light|dark" data-sky="dawn|day|sunset|dusk|night">,
 * CSS trong styles/theme.css đọc 2 thuộc tính này. Theme PrimeReact được đổi bằng cách
 * thay href của <link id="app-theme"> (khai báo trong index.html).
 *
 * Xem trước một pha bất kỳ: thêm ?sky=dawn|day|sunset|dusk|night vào URL.
 */
const MODE_KEY = 'wf_theme_mode';
const RESOLVED_KEY = 'wf_theme_resolved';
const SKY_KEY = 'wf_theme_sky';
const PHASES = Object.keys(PHASE_INFO);

export const THEME_MODES = [
  { value: 'auto', label: 'Tự động theo mặt trời', icon: 'pi pi-clock' },
  { value: 'light', label: 'Sáng', icon: 'pi pi-sun' },
  { value: 'dark', label: 'Tối', icon: 'pi pi-moon' },
];

const readMode = () => {
  try {
    return localStorage.getItem(MODE_KEY) || 'auto';
  } catch {
    return 'auto';
  }
};

const previewPhase = () => {
  const p = new URLSearchParams(window.location.search).get('sky');
  return PHASES.includes(p) ? p : null;
};

export const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const { prefs } = usePreferences();
  const { lat, lon, name } = prefs.defaultRegion;
  const [mode, setModeState] = useState(readMode);
  const [now, setNow] = useState(() => new Date());
  const [preview] = useState(previewPhase);

  // Cập nhật pha mỗi phút.
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);

  const phase = preview || skyPhase(now, lat, lon);
  const resolved = preview
    ? DARK_PHASES.includes(preview) ? 'dark' : 'light'
    : mode === 'auto'
      ? DARK_PHASES.includes(phase) ? 'dark' : 'light'
      : mode;
  const sky = preview || mode === 'auto' ? phase : resolved === 'dark' ? 'night' : 'day';

  const dayKey = now.toDateString();
  const times = useMemo(() => sunTimes(new Date(dayKey), lat, lon), [dayKey, lat, lon]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolved;
    root.dataset.sky = sky;
    root.style.colorScheme = resolved;
    const link = document.getElementById('app-theme');
    const href = `/themes/lara-${resolved}-teal/theme.css`;
    if (link && !link.getAttribute('href').endsWith(href)) link.setAttribute('href', href);
    try {
      localStorage.setItem(RESOLVED_KEY, resolved);
      localStorage.setItem(SKY_KEY, sky);
    } catch {
      // bỏ qua
    }
  }, [resolved, sky]);

  const setMode = (value) => {
    setModeState(value);
    try {
      localStorage.setItem(MODE_KEY, value);
    } catch {
      // bỏ qua
    }
  };

  const value = useMemo(
    () => ({
      mode,
      setMode,
      phase,
      sky,
      resolved,
      phaseInfo: PHASE_INFO[phase],
      sunrise: times.sunrise,
      sunset: times.sunset,
      locationName: name,
      isPreview: !!preview,
    }),
    [mode, phase, sky, resolved, times, name, preview],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
