import './WeatherSky.css';
import { WEATHER_SCENES } from '@/constants/weatherScenes';
import WeatherRain from './WeatherRain';

/** Ảnh mây nhiều lớp có độ trong suốt; chuyển động bằng CSS, không cần video. */
export default function WeatherSky({ condition, scene }) {
  const { kind, night } = scene;
  const preset = WEATHER_SCENES[kind];
  const cloudy = condition === 'cloudy' || condition === 'cloudy_night';

  return (
    <div
      className={`weather-sky weather-sky--${kind}${night ? ' weather-sky--night' : ''}${cloudy ? ' weather-sky--cloudy' : ''}`}
      style={{ '--sky-cloud-image': `url("${preset.clouds}")` }}
      aria-hidden="true"
    >
      {preset.sun && (
        <>
          <div className="weather-sky__light" />
          <div className="weather-sky__orb" />
        </>
      )}
      <div className="weather-sky__clouds weather-sky__clouds--far"><span /><span /></div>
      <div className="weather-sky__clouds weather-sky__clouds--middle"><span /><span /></div>
      <div className="weather-sky__clouds weather-sky__clouds--near"><span /><span /></div>
      {preset.mist && <div className="weather-sky__mist"><span /><span /></div>}
      {preset.lightning && <div className="weather-sky__lightning" />}
      {preset.rain && <WeatherRain intensity={preset.rain} />}
      <div className="weather-sky__haze" />
    </div>
  );
}
