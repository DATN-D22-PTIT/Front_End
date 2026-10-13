import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
      },
    },
    // Tối ưu sẵn các thư viện, tránh Vite phải tải lại trang khi lần đầu mở từng màn.
    optimizeDeps: {
      include: [
        'primereact/api',
        'primereact/autocomplete',
        'primereact/avatar',
        'primereact/button',
        'primereact/calendar',
        'primereact/checkbox',
        'primereact/column',
        'primereact/confirmdialog',
        'primereact/datatable',
        'primereact/dialog',
        'primereact/divider',
        'primereact/dropdown',
        'primereact/iconfield',
        'primereact/inputicon',
        'primereact/inputotp',
        'primereact/inputswitch',
        'primereact/inputtext',
        'primereact/menu',
        'primereact/message',
        'primereact/overlaypanel',
        'primereact/password',
        'primereact/progressbar',
        'primereact/progressspinner',
        'primereact/radiobutton',
        'primereact/selectbutton',
        'primereact/sidebar',
        'primereact/skeleton',
        'primereact/slider',
        'primereact/tabview',
        'primereact/toast',
        'primereact/tooltip',
        'react-leaflet',
        'maplibre-gl',
        '@maplibre/maplibre-gl-leaflet',
        'leaflet',
        'axios',
      ],
    },
    server: {
      port: 5173,
      // Gọi API qua proxy để tránh CORS khi dev: /api/* -> api-gateway
      proxy: {
        '/api': {
          target: env.VITE_GATEWAY_URL || 'http://localhost:8080',
          changeOrigin: true,
        },
      },
    },
  };
});
