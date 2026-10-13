import { useTranslation } from 'react-i18next';
import { levelRange } from '../../utils/levels';

/**
 * Chú giải thang màu theo mức (UV / AQI / nguy cơ dông...): chấm màu + tên mức + khoảng giá trị.
 * showRange = false: mức do backend xếp từ nhiều yếu tố (vd. nguy cơ dông) nên không ghi khoảng số.
 */
export default function LevelScale({ levels, title, showRange = true }) {
  const { t } = useTranslation('forecast');
  return (
    <div className="level-scale" aria-label={title}>
      {title && <span className="level-scale__title">{title}</span>}
      {levels.map((level, i) => (
        <span key={level.key} className="level-scale__item">
          <span className="level-dot" style={{ '--level-color': level.color }} />
          {t(level.labelKey)}
          {showRange && <span className="faint tabular">{levelRange(levels, i)}</span>}
        </span>
      ))}
    </div>
  );
}
