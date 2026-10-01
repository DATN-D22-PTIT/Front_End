import { useTranslation } from 'react-i18next';
import { LANGUAGES, getLanguage } from '@/locales';

/** Ngôn ngữ giao diện hiện tại và hàm đổi ngôn ngữ (áp dụng ngay, lưu lại cho lần sau). */
export function useLanguage() {
  const { i18n } = useTranslation();
  const current = getLanguage(i18n.resolvedLanguage || i18n.language);
  return {
    language: current.code,
    current,
    languages: LANGUAGES,
    setLanguage: (code) => i18n.changeLanguage(code),
  };
}
