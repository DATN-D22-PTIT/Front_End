import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';

/**
 * Ô cuối của thanh lọc (.data-filter-bar): nút Lọc + nút Xóa bộ lọc, căn đáy với các ô có nhãn.
 * @param applyLabel  nhãn nút Lọc (mặc định data:filters.apply)
 */
export default function FilterActions({ onApply, onReset, applyLabel, applyDisabled }) {
  const { t } = useTranslation('data');
  return (
    <div className="field data-filter-bar__actions-field">
      <label className="data-filter-bar__label-placeholder" aria-hidden="true">
        &nbsp;
      </label>
      <div className="data-filter-bar__actions row">
        <Button
          label={applyLabel || t('filters.apply')}
          icon="pi pi-filter"
          className="data-filter-bar__btn-apply"
          onClick={onApply}
          disabled={applyDisabled}
        />
        <Button
          icon="pi pi-filter-slash"
          outlined
          className="data-filter-bar__btn-reset"
          onClick={onReset}
          aria-label={t('common:actions.clearFilter')}
          tooltip={t('common:actions.clearFilter')}
          tooltipOptions={{ position: 'top' }}
        />
      </div>
    </div>
  );
}
