import { createContext, useCallback, useMemo, useRef } from 'react';
import { Toast } from 'primereact/toast';
import i18n from '@/locales/i18n';

export const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const toastRef = useRef(null);

  const show = useCallback((severity, summary, detail) => {
    toastRef.current?.show({ severity, summary, detail, life: 4000 });
  }, []);

  const value = useMemo(
    () => ({
      // Tiêu đề mặc định dịch lúc gọi để theo ngôn ngữ hiện tại.
      success: (detail, summary = i18n.t('common:toast.success')) => show('success', summary, detail),
      error: (detail, summary = i18n.t('common:toast.error')) => show('error', summary, detail),
      info: (detail, summary = i18n.t('common:toast.info')) => show('info', summary, detail),
      warn: (detail, summary = i18n.t('common:toast.warn')) => show('warn', summary, detail),
    }),
    [show],
  );

  return (
    <ToastContext.Provider value={value}>
      <Toast ref={toastRef} position="top-right" />
      {children}
    </ToastContext.Provider>
  );
}
