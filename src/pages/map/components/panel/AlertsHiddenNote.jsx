import { useTranslation } from 'react-i18next';

/**
 * Nội dung thông báo (toast) sau khi bấm "Ẩn" ở thẻ Cảnh báo: chỉ chỗ bật lại (Lớp dữ liệu › Mở rộng) + nút "Hoàn tác" bật lại ngay.
 * @param onUndo  () => void
 */
export default function AlertsHiddenNote({ onUndo }) {
  const { t } = useTranslation('map');
  return (
    <span>
      {t('advisory.hidden')}{' '}
      <button type="button" className="map-alerts-undo" onClick={onUndo}>
        {t('advisory.undo')}
      </button>
    </span>
  );
}
