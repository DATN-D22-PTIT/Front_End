import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { formatNumber, formatTime } from '@/utils/format';
import { DAYLIGHT_SAME_SEC, MOON_TARGETS } from '../../constants/sunMoon';
import {
  daysFromToday,
  moonIlluminationOf,
  moonKeyOf,
  moonPhaseAt,
  nextMoonPhase,
  sunAltitudeNow,
  sunArcFraction,
  sunDay,
} from '../../utils/astronomy';
import { dayText, durationText } from '../../utils/display';
import { useNow } from '../../hooks/useNow';
import FactList from '../common/FactList';
import MoonPhaseIcon from './MoonPhaseIcon';
import SunArc from './SunArc';
import './SunMoonCard.css';

const noonOf = (d) => {
  const x = new Date(d);
  x.setHours(12, 0, 0, 0);
  return x;
};

/** "1 phút 4 giây" / "48 giây" cho chênh lệch độ dài ngày (giây, không dấu). */
function deltaText(t, seconds) {
  const total = Math.round(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m ? t('units.minutesSeconds', { m, s }) : t('units.seconds', { value: s });
}

/**
 * Thẻ "Mặt trời & Mặt trăng" của ngày hôm nay tại vị trí đang xem: cung mặt trời (vị trí hiện tại, giờ vàng), giờ mọc /
 * lặn, độ dài ngày so với hôm qua, giờ nắng dự kiến; pha trăng, % đĩa sáng, ngày trăng tròn / trăng mới kế tiếp.
 * Giờ mọc / lặn, độ dài ngày, pha trăng lấy từ /forecast/daily (service2); API chưa có thì tự tính theo tọa độ.
 * Giờ vàng và chênh lệch với hôm qua luôn tính ở FE (cùng công thức cho hai ngày).
 */
export default function SunMoonCard({ weather, location }) {
  const { t } = useTranslation('forecast');
  const now = useNow();
  const lat = location?.lat ?? null;
  const lon = location?.lon ?? null;
  const dayKey = now.toDateString();
  const today = weather.daily.find((d) => d.dayOffset === 0) ?? null;
  const tomorrow = weather.daily.find((d) => d.dayOffset === 1) ?? null;

  // Tính lại theo ngày (không theo từng phút) - dò độ cao mặt trời cả ngày.
  const calc = useMemo(() => {
    const date = new Date(dayKey);
    const yesterday = new Date(date);
    yesterday.setDate(yesterday.getDate() - 1);
    return { today: sunDay(date, lat, lon), yesterday: sunDay(yesterday, lat, lon), tomorrow: sunDay(new Date(date.getTime() + 86400000), lat, lon) };
  }, [dayKey, lat, lon]);

  const sunrise = today?.sunrise ?? calc.today?.sunrise ?? null;
  const sunset = today?.sunset ?? calc.today?.sunset ?? null;
  const daylight = today?.daylight ?? (calc.today?.daylightSec != null ? calc.today.daylightSec / 3600 : null);
  const deltaSec =
    calc.today?.daylightSec != null && calc.yesterday?.daylightSec != null ? calc.today.daylightSec - calc.yesterday.daylightSec : null;
  const fraction = sunArcFraction(now, sunrise, sunset);
  const at = (d) => (d ? sunArcFraction(d, sunrise, sunset) : null);
  const golden = calc.today;
  const range = (a, b) => (a && b ? `${formatTime(a)}–${formatTime(b)}` : '-');

  let daylightSub = null;
  if (deltaSec != null) {
    if (Math.abs(deltaSec) < DAYLIGHT_SAME_SEC) daylightSub = t('sunMoon.daylightSame');
    else daylightSub = t(deltaSec > 0 ? 'sunMoon.daylightLonger' : 'sunMoon.daylightShorter', { value: deltaText(t, Math.abs(deltaSec)) });
  }

  let sunStatus = null;
  if (fraction != null && fraction < 0) sunStatus = t('sunMoon.beforeSunrise', { time: formatTime(sunrise) });
  else if (fraction != null && fraction > 1) {
    const next = tomorrow?.sunrise ?? calc.tomorrow?.sunrise;
    sunStatus = next ? t('sunMoon.afterSunset', { time: formatTime(next) }) : t('sunMoon.afterSunsetShort');
  } else if (fraction != null) {
    const altitude = sunAltitudeNow(now, lat, lon);
    sunStatus = altitude == null ? null : t('sunMoon.sunAltitude', { value: altitude });
  }

  // Pha trăng: của API (12:00 hôm nay), thiếu thì ước tính theo tháng giao hội.
  const apiMoon = today?.moon ?? null;
  const moon = apiMoon ?? moonPhaseAt(noonOf(now));
  const moonKey = moon.key ?? moonKeyOf(moon.phase);
  const illumination = moon.illumination ?? moonIlluminationOf(moon.phase);
  const moonPoints = weather.daily.filter((d) => d.moon).map((d) => ({ time: noonOf(d.date), phase: d.moon.phase }));
  const series = moonPoints.length ? moonPoints : [{ time: noonOf(now), phase: moon.phase }];
  // service2 chỉ gắn khóa FULL / NEW cho đúng ngày (địa phương) xảy ra trăng tròn / trăng non: có trong 10 ngày dự báo
  // thì lấy ngày đó, không thì nội suy / ngoại suy theo pha.
  const eventDay = (key) => weather.daily.find((d) => d.dayOffset >= 0 && d.moon?.key === key)?.date ?? null;
  const nextFull = eventDay('FULL') ?? nextMoonPhase(series, MOON_TARGETS.FULL, now);
  const nextNew = eventDay('NEW') ?? nextMoonPhase(series, MOON_TARGETS.NEW, now);
  const whenText = (date) => {
    if (!date) return { value: '-', sub: null };
    const days = daysFromToday(date, now);
    if (days === 0) return { value: t('common:time.today'), sub: null };
    if (days === 1) return { value: t('common:time.tomorrow'), sub: dayText(date) };
    return { value: dayText(date), sub: t('sunMoon.inDays', { count: days }) };
  };
  const full = whenText(nextFull);
  const fresh = whenText(nextNew);
  const moonLabel = t(`sunMoon.moonPhases.${moonKey}`);

  const hasSun = sunrise || sunset;

  const sunFacts = [
    { key: 'daylight', icon: 'pi pi-clock', label: t('sunMoon.daylight'), value: durationText(daylight), sub: daylightSub },
    {
      key: 'golden',
      icon: 'pi pi-camera',
      label: t('sunMoon.goldenHour'),
      value: range(golden?.goldenMorning.start, golden?.goldenMorning.end),
      sub: golden?.goldenEvening.start ? range(golden.goldenEvening.start, golden.goldenEvening.end) : null,
      title: t('sunMoon.goldenHourHint'),
    },
    { key: 'sunshine', icon: 'pi pi-sun', label: t('sunMoon.sunshine'), value: durationText(today?.sunshine) },
  ];

  const moonFacts = [
    { key: 'illumination', label: t('sunMoon.illumination'), value: `${formatNumber(illumination, 0)}%` },
    { key: 'full', label: t('sunMoon.nextFull'), value: full.value, sub: full.sub },
    { key: 'new', label: t('sunMoon.nextNew'), value: fresh.value, sub: fresh.sub },
  ];

  return (
    <section className="panel sun-moon-card">
      <div className="panel__header flex-wrap">
        <h3 className="panel__title">
          <i className="pi pi-sun mr-2 faint" />
          {t('sunMoon.title')}
        </h3>
        <span className="faint text-12-5">{dayText(now)}</span>
      </div>
      <div className="panel__body sun-moon">
        <div className="sun-moon__sun">
          {hasSun ? (
            <>
              <SunArc
                fraction={fraction}
                goldenMorningTo={at(golden?.goldenMorning.end)}
                goldenEveningFrom={at(golden?.goldenEvening.start)}
                label={t('sunMoon.arcLabel', { sunrise: formatTime(sunrise), sunset: formatTime(sunset) })}
              />
              <div className="sun-moon__times">
                <span className="stack">
                  <span className="faint text-12">
                    <i className="pi pi-arrow-up sun-rise-icon mr-1 text-11" />
                    {t('sunMoon.sunrise')}
                  </span>
                  <b className="tabular">{formatTime(sunrise)}</b>
                </span>
                {sunStatus && <span className="sun-moon__status">{sunStatus}</span>}
                <span className="stack align-items-end">
                  <span className="faint text-12">
                    {t('sunMoon.sunset')}
                    <i className="pi pi-arrow-down sun-set-icon ml-1 text-11" />
                  </span>
                  <b className="tabular">{formatTime(sunset)}</b>
                </span>
              </div>
            </>
          ) : (
            <div className="faint text-12-5 py-3">
              <i className="pi pi-info-circle mr-2" />
              {t('sunMoon.noSunData')}
            </div>
          )}
          <FactList items={sunFacts} />
        </div>

        <div className="sun-moon__moon">
          <div className="sun-moon__moon-head">
            <MoonPhaseIcon phase={moon.phase} size={64} title={moonLabel} />
            <div className="stack">
              <b className="sun-moon__moon-name">{moonLabel}</b>
              <span className="faint text-12">{t('sunMoon.moonAt', { time: formatTime(noonOf(now)) })}</span>
              {!apiMoon && <span className="faint text-11">{t('sunMoon.estimated')}</span>}
            </div>
          </div>
          <FactList items={moonFacts} />
        </div>
      </div>
    </section>
  );
}
