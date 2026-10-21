import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/useAuth';
import { usePreferences } from '@/hooks/usePreferences';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/hooks/useToast';
import { PREFERENCES_SYNC, TEMP_UNITS, WIND_UNITS } from '@/constants/preferences';
import { THEME_MODES } from '@/constants/theme';
import { LANGUAGES } from '@/locales';
import { preferencesApi } from '@/services/preferencesApi';
import { getErrorMessage } from '@/utils/apiError';

const ALLOWED = {
  tempUnit: TEMP_UNITS.map((u) => u.value),
  windUnit: WIND_UNITS.map((u) => u.value),
  language: LANGUAGES.map((l) => l.code),
  themeMode: THEME_MODES.map((m) => m.value),
};

const isProvinceCode = (code) => typeof code === 'string' && PREFERENCES_SYNC.PROVINCE_CODE.test(code);
const allowed = (field, value) => (ALLOWED[field].includes(value) ? value : null);

/**
 * Giá trị của trình duyệt theo dạng body PUT /preferences. Giá trị server không nhận (vị trí mặc định là phường / xã,
 * bản lưu cũ hỏng) = null: không đồng bộ trường đó.
 */
const localValues = (prefs, language, themeMode) => ({
  defaultRegionCode: isProvinceCode(prefs.defaultRegion?.code) ? prefs.defaultRegion.code : null,
  tempUnit: allowed('tempUnit', prefs.tempUnit),
  windUnit: allowed('windUnit', prefs.windUnit),
  language: allowed('language', language),
  themeMode: allowed('themeMode', themeMode),
});

/** Giá trị server đang lưu (GET /preferences), null = chưa lưu hoặc không hợp lệ. */
const serverValues = (data) => ({
  defaultRegionCode: isProvinceCode(data?.defaultRegion?.code) ? data.defaultRegion.code : null,
  tempUnit: allowed('tempUnit', data?.tempUnit),
  windUnit: allowed('windUnit', data?.windUnit),
  language: allowed('language', data?.language),
  themeMode: allowed('themeMode', data?.themeMode),
});

/** Các trường của trình duyệt khác server (bỏ qua trường không đồng bộ được); null = không có gì để gửi. */
function changedFields(local, server) {
  const patch = Object.fromEntries(Object.entries(local).filter(([field, value]) => value != null && value !== server[field]));
  return Object.keys(patch).length ? patch : null;
}

/**
 * Đồng bộ tùy chọn cá nhân với tài khoản (UC6.4, GET / PUT /preferences của service1). Không hiển thị gì; đặt bên trong
 * AuthProvider, ToastProvider và ThemeProvider (App.jsx).
 * - Khách: chỉ dùng localStorage (PreferencesProvider, ngôn ngữ của i18n, chế độ giao diện của ThemeProvider).
 * - Đăng nhập (và mở lại ứng dụng khi còn phiên): tải tùy chọn của tài khoản; trường server đã lưu được áp dụng lên trình
 *   duyệt (vị trí mặc định, đơn vị, ngôn ngữ, giao diện); trường server chưa có (tài khoản mới) được gửi lên từ giá trị
 *   của trình duyệt. Vị trí mặc định là phường / xã (đặt ở trang Dự báo) chỉ lưu ở trình duyệt và được giữ nguyên.
 * - Người dùng đổi tùy chọn: áp dụng ngay ở trình duyệt (lạc quan), gửi PUT phần thay đổi sau PREFERENCES_SYNC.DEBOUNCE_MS
 *   (gộp nhiều lần đổi, các lần gửi chạy tuần tự); lỗi thì báo toast, giá trị vẫn giữ ở trình duyệt và được gửi lại ở lần
 *   đổi sau.
 * - Không tải được tùy chọn của tài khoản: giữ giá trị của trình duyệt, chỉ gửi những gì người dùng đổi sau đó.
 * - Đăng xuất: giữ nguyên giá trị đang dùng ở trình duyệt.
 * Server được coi là đang giữ đúng những gì đã tải / đã gửi thành công (serverRef); đổi ở thiết bị khác chỉ được nhận lại
 * ở lần đăng nhập / mở ứng dụng sau.
 */
export default function PreferencesSync() {
  const { t, i18n } = useTranslation('account');
  const { user } = useAuth();
  const { prefs, updatePrefs } = usePreferences();
  const { mode, setMode } = useTheme();
  const toast = useToast();
  const userId = user?.id ?? null;
  const language = i18n.resolvedLanguage || i18n.language;

  const local = localValues(prefs, language, mode);
  const localKey = JSON.stringify(local);
  const latest = useRef({});
  latest.current = { local, prefs, mode, userId, setMode, updatePrefs, toast, t };

  // Tài khoản đã tải xong tùy chọn (hoặc tải lỗi): từ đó mới gửi thay đổi lên.
  const [readyFor, setReadyFor] = useState(null);
  const serverRef = useRef(null);
  const queue = useRef(Promise.resolve());

  // Đăng nhập / đổi tài khoản / mở lại ứng dụng khi còn phiên: tải tùy chọn của tài khoản rồi áp dụng.
  useEffect(() => {
    serverRef.current = null;
    setReadyFor(null);
    if (!userId) return undefined;
    const controller = new AbortController();
    preferencesApi
      .get({ signal: controller.signal })
      .then((data) => {
        const server = serverValues(data);
        serverRef.current = server;
        const { prefs: current, mode: currentMode } = latest.current;
        const patch = {};
        // Vị trí mặc định phường / xã chỉ có ở trình duyệt này: giữ nguyên, không lấy tỉnh của server đè lên.
        if (server.defaultRegionCode && isProvinceCode(current.defaultRegion?.code) && server.defaultRegionCode !== current.defaultRegion.code) {
          const { code, name, lat, lon } = data.defaultRegion;
          patch.defaultRegion = { code, name, lat, lon };
        }
        if (server.tempUnit && server.tempUnit !== current.tempUnit) patch.tempUnit = server.tempUnit;
        if (server.windUnit && server.windUnit !== current.windUnit) patch.windUnit = server.windUnit;
        if (Object.keys(patch).length) latest.current.updatePrefs(patch);
        if (server.themeMode && server.themeMode !== currentMode) latest.current.setMode(server.themeMode);
        if (server.language && server.language !== (i18n.resolvedLanguage || i18n.language)) i18n.changeLanguage(server.language);
        setReadyFor(userId);
      })
      .catch((error) => {
        if (controller.signal.aborted || error?.code === 'ERR_CANCELED') return;
        // Không biết server đang lưu gì: coi như bằng giá trị hiện tại để không ghi đè, chỉ gửi những gì đổi sau đó.
        serverRef.current = { ...latest.current.local };
        setReadyFor(userId);
      });
    return () => controller.abort();
  }, [userId, i18n]);

  // Tùy chọn của trình duyệt khác server (người dùng vừa đổi, hoặc server chưa có): gửi phần khác sau một khoảng chờ.
  useEffect(() => {
    if (!userId || readyFor !== userId || !serverRef.current) return undefined;
    if (!changedFields(latest.current.local, serverRef.current)) return undefined;
    const timer = setTimeout(() => {
      queue.current = queue.current.then(async () => {
        const server = serverRef.current;
        const patch = server && latest.current.userId === userId ? changedFields(latest.current.local, server) : null;
        if (!patch) return;
        try {
          await preferencesApi.update(patch);
          if (serverRef.current === server) serverRef.current = { ...server, ...patch };
        } catch (error) {
          if (latest.current.userId !== userId) return; // đã đăng xuất / đổi tài khoản trong lúc gửi
          latest.current.toast.error(getErrorMessage(error, latest.current.t('preferences.syncError')));
        }
      });
    }, PREFERENCES_SYNC.DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [localKey, userId, readyFor]);

  return null;
}
