import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDateTime, formatWeekday } from '@/utils/format';
import { TIMELINE } from '@/pages/map/constants/mapConfig';
import { dayMarks } from '@/pages/map/utils/timeline';
import '@/pages/map/components/controls/MapTimeline.css';

/** Vị trí tâm nút kéo của bước ở vị trí pos (0..1), như thanh thời gian trang Bản đồ. */
const thumbLeft = (pos) => `calc(${TIMELINE.THUMB_PX / 2}px + (100% - ${TIMELINE.THUMB_PX}px) * ${pos})`;

/**
 * Thanh thời gian kết quả mô phỏng (các giờ của GET /sessions/{id}/timeline): nút phát / dừng, giờ đang xem (giờ thứ mấy của
 * kỳ mô phỏng), thanh trượt có mốc ngày. Dùng lại giao diện thanh thời gian của trang Bản đồ (MapTimeline.css, dayMarks).
 *
 * @param steps  [{ time: ISO, at: Date }]
 */
export default function SimTimeline({ steps, index, onChange, playing, onTogglePlay, loading }) {
  const { t } = useTranslation('simulation');
  const marks = useMemo(() => dayMarks(steps), [steps]);
  if (!steps.length) return null;
  const last = steps.length - 1;
  const step = steps[index] || steps[0];
  const playLabel = playing ? t('timeline.pause') : t('timeline.play');
  const hourText = t('timeline.hourN', { hour: index + 1, total: steps.length });

  return (
    <div className="map-timeline sim-timeline is-forecast" role="group" aria-label={t('timeline.title')}>
      <button
        type="button"
        className="map-timeline__play"
        aria-label={playLabel}
        title={playLabel}
        aria-pressed={Boolean(playing)}
        onClick={onTogglePlay}
        disabled={steps.length < 2}
      >
        <i className={`pi ${playing ? 'pi-pause' : 'pi-play'}`} aria-hidden="true" />
      </button>
      <div className="map-timeline__body">
        <div className="map-timeline__head">
          <span className="map-timeline__time">{formatDateTime(step.at)}</span>
          <span className="map-timeline__ahead">{hourText}</span>
          {loading && <i className="pi pi-spin pi-spinner map-timeline__spinner" aria-label={t('timeline.loading')} />}
        </div>
        <div className="map-timeline__track">
          <input
            type="range"
            className="map-timeline__range"
            min={0}
            max={last}
            step={1}
            value={index}
            aria-label={t('timeline.slider')}
            aria-valuetext={`${formatDateTime(step.at)}, ${hourText}`}
            style={{ '--progress': thumbLeft(last > 0 ? index / last : 0) }}
            onChange={(e) => onChange(Number(e.target.value))}
          />
          <div className="map-timeline__days" aria-hidden="true">
            {marks.map((m) => (
              <span key={m.index} className="map-timeline__day" style={{ left: thumbLeft(m.pos) }}>
                {formatWeekday(m.at)}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
