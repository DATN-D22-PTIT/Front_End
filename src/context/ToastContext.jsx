import { createContext, useCallback, useMemo, useRef } from 'react';
import { Toast } from 'primereact/toast';

export const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const toastRef = useRef(null);

  const show = useCallback((severity, summary, detail) => {
    toastRef.current?.show({ severity, summary, detail, life: 4000 });
  }, []);

  const value = useMemo(
    () => ({
      success: (detail, summary = 'Thành công') => show('success', summary, detail),
      error: (detail, summary = 'Lỗi') => show('error', summary, detail),
      info: (detail, summary = 'Thông báo') => show('info', summary, detail),
      warn: (detail, summary = 'Cảnh báo') => show('warn', summary, detail),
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
