// Chép theme PrimeReact sáng/tối ra public/themes để đổi theme lúc chạy (xem src/context/ThemeContext.jsx).
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'node_modules', 'primereact', 'resources', 'themes');
const dest = join(root, 'public', 'themes');
const THEMES = ['lara-light-teal', 'lara-dark-teal'];

mkdirSync(dest, { recursive: true });
for (const theme of THEMES) {
  const from = join(src, theme);
  if (!existsSync(from)) throw new Error(`Không tìm thấy theme ${theme}. Hãy chạy npm install.`);
  cpSync(from, join(dest, theme), { recursive: true });
}
console.log(`Đã chép ${THEMES.length} theme vào public/themes`);
