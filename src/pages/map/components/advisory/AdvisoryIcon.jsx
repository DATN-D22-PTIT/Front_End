import { useTranslation } from 'react-i18next';
import { advisoryType, levelTone } from '../../utils/advisory';

/**
 * Ô icon của một cảnh báo: icon theo loại (ADVISORY_TYPES), màu theo mức INFO / WARNING / DANGER (token --advisory-*).
 * label: chữ cho trình đọc màn hình / tooltip (mặc định tên mức).
 */
export default function AdvisoryIcon({ type, level, label, small = false }) {
  const { t } = useTranslation('map');
  const text = label || t(`advisory.levels.${levelTone(level)}`);
  return (
    <span className={`adv-icon adv--${levelTone(level)} ${small ? 'adv-icon--sm' : ''}`} role="img" aria-label={text} title={text}>
      <i className={advisoryType(type).icon} aria-hidden="true" />
    </span>
  );
}
