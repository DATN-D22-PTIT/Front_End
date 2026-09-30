/** Nhãn + ô nhập + thông báo lỗi, dùng chung cho các form. */
export default function FormField({ id, label, error, required, hint, children }) {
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
        <small className="p-error">{error}</small>
      ) : (
        hint && <small className="text-500">{hint}</small>
      )}
    </div>
  );
}
