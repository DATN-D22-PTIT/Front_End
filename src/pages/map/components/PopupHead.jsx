import { useTranslation } from 'react-i18next';

/** Đầu popup bản đồ: tiêu đề, phụ đề, nút thao tác thêm (actions, vd. ngôi sao yêu thích) và nút đóng. */
export default function PopupHead({ title, subtitle, actions, onClose }) {
  const { t } = useTranslation();
  const close = (
    <button type="button" className="icon-btn icon-btn--sm" aria-label={t('common:actions.close')} onClick={onClose}>
      <i className="pi pi-times text-12" />
    </button>
  );
  return (
    <div className="prov-popup__head">
      <div className="min-w-0">
        <div className="prov-popup__name">{title}</div>
        {subtitle && <div className="faint text-11-5">{subtitle}</div>}
      </div>
      {actions ? (
        <div className="prov-popup__head-actions">
          {actions}
          {close}
        </div>
      ) : (
        close
      )}
    </div>
  );
}
