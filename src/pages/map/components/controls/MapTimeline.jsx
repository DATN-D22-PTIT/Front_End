import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDayTime, formatTime, formatWeekday } from '@/utils/format';
import { TIMELINE } from '../../constants/mapConfig';
import { dayMarks, hoursAhead } from '../../utils/timeline';
import './MapTimeline.css';

/** Vị trí tâm nút kéo của bước ở vị trí pos (0..1) trên thanh trượt (nút không vượt ra ngoài 2 đầu thanh). */
const thumbLeft = (pos) => `calc(${TIMELINE.THUMB_PX / 2}px + (100% - ${TIMELINE.THUMB_PX}px) * ${pos})`;

/**
 * Thanh thời gian (bước 1 giờ, số giờ theo danh sách backend trả - hiện 24 giờ): nút phát / dừng, giờ đang xem ("Hiện tại"
 * hoặc thứ + giờ dự báo, sau bao nhiêu giờ), thanh trượt có mốc ngày; giờ đang xem áp dụng cho giá trị lớp tỉnh / xã và
 * bản đồ nhiệt. Thanh trượt là input range gốc (bàn phím: mũi tên, Home, End).
 *
 * @param steps         bước của thanh (useWeatherTimes().steps), bước 0 = hiện tại
 * @param index         bước đang xem
 * @param onChange      (index) => void
 * @param loading       đang tải số liệu của giờ đang xem
 */
export default function MapTimeline({ steps, index, onChange, playing, onTogglePlay, onReset, loading }) {
  const { t } = useTranslation('map');
  const marks = useMemo(() => dayMarks(steps), [steps]);
  const last = steps.length - 1;
  const step = steps[index] || steps[0];
  const isNow = index === 0;
  const ahead = hoursAhead(steps, index);
  const label = isNow ? t('timeline.now') : formatDayTime(step.at);
  const valueText = isNow
    ? t('timeline.nowAt', { time: formatTime(step.at) })
    : t('timeline.forecastAt', { time: formatDayTime(step.at), hours: ahead });
  // Số khung giờ của thanh (theo backend, hiện 24): "Phát 24 giờ tới".
  const playLabel = playing ? t('timeline.pause') : t('timeline.play', { hours: steps.length });

  return (
    <div className={`map-float map-timeline ${isNow ? '' : 'is-forecast'}`} role="group" aria-label={t('timeline.title')}>
      <button
        type="button"
        className="map-timeline__play"
        aria-label={playLabel}
        title={playLabel}
        aria-pressed={Boolean(playing)}
        onClick={onTogglePlay}
      >
        <i className={`pi ${playing ? 'pi-pause' : 'pi-play'}`} aria-hidden="true" />
      </button>
      <div className="map-timeline__body">
        <div className="map-timeline__head">
          <span className="map-timeline__time">
            {label}
            {isNow && <span className="map-timeline__clock">{formatTime(step.at)}</span>}
          </span>
          {!isNow && <span className="map-timeline__ahead">{t('timeline.ahead', { hours: ahead })}</span>}
          {loading && <i className="pi pi-spin pi-spinner map-timeline__spinner" aria-label={t('timeline.loading')} />}
          {!isNow && (
            <button type="button" className="map-timeline__now" onClick={onReset}>
              {t('timeline.backToNow')}
            </button>
          )}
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
            aria-valuetext={valueText}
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
