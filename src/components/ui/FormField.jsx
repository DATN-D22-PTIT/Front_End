import { useTranslation } from 'react-i18next';
import { fieldErrorText } from '@/utils/validators';

/**
 * Nhãn + ô nhập + thông báo lỗi, dùng chung cho các form.
 * error: khóa lỗi validate { key, options } (dịch lúc render, đổi ngôn ngữ vẫn đúng) hoặc chuỗi lỗi backend.
 */
export default function FormField({ id, label, error, required, hint, children }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-column gap-2 mb-3">
      {label && (
        <label htmlFor={id} className="font-medium text-900">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <small className="p-error">{fieldErrorText(error, t)}</small>
      ) : (
        hint && <small className="text-500">{hint}</small>
      )}
    </div>
  );
}
