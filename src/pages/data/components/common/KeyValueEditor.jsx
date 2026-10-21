import { useTranslation } from 'react-i18next';
import { InputText } from 'primereact/inputtext';
import { Button } from 'primereact/button';
import { newRow } from '../../utils/keyValue';

/**
 * Bảng nhập cặp khóa / giá trị (chỉ số model, cấu hình nguồn). Giá trị nhập dạng chữ; số, true / false, mảng, object
 * JSON được chuyển đúng kiểu khi gửi (utils/keyValue.parseValue).
 * @param rows      [{ id, key, value }]
 * @param onChange  (rows) => void
 * @param invalid   tô đỏ các ô (có lỗi ở FormField bọc ngoài)
 */
export default function KeyValueEditor({ id, rows, onChange, keyPlaceholder, valuePlaceholder, invalid, disabled }) {
  const { t } = useTranslation('data');
  const update = (rowId, field, value) => onChange(rows.map((r) => (r.id === rowId ? { ...r, [field]: value } : r)));
  const remove = (rowId) => onChange(rows.filter((r) => r.id !== rowId));
  const cls = invalid ? 'p-invalid' : '';

  return (
    <div className="data-kv" id={id}>
      {rows.map((r, i) => (
        <div key={r.id} className="data-kv__row">
          <InputText
            value={r.key}
            onChange={(e) => update(r.id, 'key', e.target.value)}
            placeholder={keyPlaceholder || t('keyValue.key')}
            aria-label={t('keyValue.keyN', { n: i + 1 })}
            className={cls}
            disabled={disabled}
          />
          <InputText
            value={r.value}
            onChange={(e) => update(r.id, 'value', e.target.value)}
            placeholder={valuePlaceholder || t('keyValue.value')}
            aria-label={t('keyValue.valueN', { n: i + 1 })}
            className={cls}
            disabled={disabled}
          />
          <Button
            type="button"
            icon="pi pi-trash"
            rounded
            text
            severity="secondary"
            aria-label={t('keyValue.remove')}
            onClick={() => remove(r.id)}
            disabled={disabled}
          />
        </div>
      ))}
      <Button
        type="button"
        label={t('keyValue.add')}
        icon="pi pi-plus"
        size="small"
        text
        className="data-kv__add"
        onClick={() => onChange([...rows, newRow()])}
        disabled={disabled}
      />
    </div>
  );
}
