/**
 * Danh mục ngôn ngữ giao diện.
 *
 * Mỗi ngôn ngữ có đúng một file `src/locales/<code>/translation.json`. Mục cấp 1 trong file là một namespace
 * (common, nav, map, forecast...), dùng trong code dạng `t('map:search.placeholder')`.
 * File được nạp tự động, nên thêm ngôn ngữ mới chỉ cần:
 *   1. sao chép `vi/translation.json` thành `<code>/translation.json` và dịch nội dung;
 *   2. khai báo ngôn ngữ trong LANGUAGES bên dưới.
 * Khóa thiếu ở ngôn ngữ mới sẽ tự lấy theo FALLBACK_LANGUAGE.
 */
export const LANGUAGES = [
  { code: 'vi', label: 'Tiếng Việt', short: 'VI', intl: 'vi-VN' },
  { code: 'en', label: 'English', short: 'EN', intl: 'en-US' },
];

export const DEFAULT_LANGUAGE = 'vi';
export const FALLBACK_LANGUAGE = 'vi';

const files = import.meta.glob('./*/translation.json', { eager: true, import: 'default' });

/** { vi: { common: {...}, map: {...} }, en: {...} } – mỗi mục cấp 1 của translation.json là một namespace. */
export const resources = {};
for (const [path, data] of Object.entries(files)) {
  const [, lng] = path.match(/^\.\/([^/]+)\/translation\.json$/);
  resources[lng] = data;
}

export const NAMESPACES = [...new Set(Object.values(resources).flatMap((r) => Object.keys(r)))];

export const getLanguage = (code) => LANGUAGES.find((l) => l.code === code) || LANGUAGES.find((l) => l.code === DEFAULT_LANGUAGE);
