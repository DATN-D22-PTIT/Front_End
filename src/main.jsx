import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { PrimeReactProvider } from 'primereact/api';

// Theme PrimeReact (sáng/tối) được nạp qua <link id="app-theme"> trong index.html.
import 'primereact/resources/primereact.min.css';
import 'primeicons/primeicons.css';
import 'primeflex/primeflex.css';
import '@/styles/theme.css';
import '@/styles/app.css';
import '@/styles/components.css';

import i18n from '@/locales/i18n';
import App from '@/App';

// Không truyền locale thì PrimeReactProvider đặt lại về 'en' lúc mount, ghi đè ngôn ngữ đã chọn (ngày của Calendar thành mm/dd).
const primeConfig = { ripple: true, locale: i18n.resolvedLanguage || i18n.language };

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <PrimeReactProvider value={primeConfig}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </PrimeReactProvider>
  </React.StrictMode>,
);
