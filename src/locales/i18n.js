import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { addLocale, localeOptions, locale as setPrimeLocale } from 'primereact/api';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { DEFAULT_LANGUAGE, FALLBACK_LANGUAGE, LANGUAGES, NAMESPACES, resources } from '@/locales';

const supported = LANGUAGES.map((l) => l.code);

/** Ngôn ngữ ban đầu: ngôn ngữ người dùng đã chọn trước đó, chưa chọn thì dùng mặc định (tiếng Việt). */
function initialLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.LANGUAGE);
    if (supported.includes(saved)) return saved;
  } catch {
    // Trình duyệt chặn localStorage.
  }
  return DEFAULT_LANGUAGE;
}

// Bản dịch cho component PrimeReact (Calendar, DataTable, Dialog xác nhận...): mục "primereact" trong
// locales/<ngôn ngữ>/translation.json, tên khóa đúng theo locale của PrimeReact (prevMonth, aria.prevPageLabel...).
// addLocale chỉ ghép nông với mặc định tiếng Anh, nên ghép riêng mục aria để khóa aria thiếu vẫn lấy mặc định của PrimeReact.
const PRIME_DEFAULT_ARIA = { ...localeOptions('en').aria };
for (const code of supported) {
  const options = resources[code]?.primereact;
  if (options) addLocale(code, { ...options, aria: { ...PRIME_DEFAULT_ARIA, ...options.aria } });
}

function applyLanguage(lng) {
  document.documentElement.lang = lng;
  if (resources[lng]?.primereact) setPrimeLocale(lng);
}

/** Chỉ lưu khi người dùng chủ động đổi ngôn ngữ (nút 🌐 hoặc Tài khoản → Tùy chọn). */
function rememberLanguage(lng) {
  try {
    localStorage.setItem(STORAGE_KEYS.LANGUAGE, lng);
  } catch {
    // Không lưu được: vẫn dùng trong phiên hiện tại.
  }
}

i18n.use(initReactI18next).init({
  resources,
  lng: initialLanguage(),
  fallbackLng: FALLBACK_LANGUAGE,
  supportedLngs: supported,
  ns: NAMESPACES,
  defaultNS: 'common',
  interpolation: { escapeValue: false }, // React đã tự escape
  returnNull: false,
});

i18n.on('languageChanged', (lng) => {
  applyLanguage(lng);
  rememberLanguage(lng);
});
applyLanguage(i18n.language);

export default i18n;
