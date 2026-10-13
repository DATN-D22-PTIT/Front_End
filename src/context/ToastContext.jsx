import { createContext, useCallback, useMemo, useRef } from 'react';
import { Toast } from 'primereact/toast';
import i18n from '@/locales/i18n';
import { TOAST_LIFE } from '@/constants/toast';

export const ToastContext = createContext(null);

/**
 * toast.success | error | info | warn(detail, summary?, options?)
 * - summary: tiêu đề; null / bỏ trống = tiêu đề mặc định theo loại (dịch lúc gọi để theo ngôn ngữ hiện tại).
 * - options.life: thời gian hiển thị (ms) của riêng lần gọi này, mặc định TOAST_LIFE.DEFAULT.
 */
export function ToastProvider({ children }) {
  const toastRef = useRef(null);

  const show = useCallback((severity, summary, detail, options) => {
    toastRef.current?.show({ severity, summary, detail, life: options?.life ?? TOAST_LIFE.DEFAULT });
  }, []);

  const value = useMemo(
    () => ({
      success: (detail, summary, options) => show('success', summary ?? i18n.t('common:toast.success'), detail, options),
      error: (detail, summary, options) => show('error', summary ?? i18n.t('common:toast.error'), detail, options),
      info: (detail, summary, options) => show('info', summary ?? i18n.t('common:toast.info'), detail, options),
      warn: (detail, summary, options) => show('warn', summary ?? i18n.t('common:toast.warn'), detail, options),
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
