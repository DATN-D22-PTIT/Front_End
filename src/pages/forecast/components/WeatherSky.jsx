import './WeatherSky.css';

/** Ảnh mây nhiều lớp có độ trong suốt; chuyển động bằng CSS, không cần video. */
export default function WeatherSky({ condition }) {
  const night = condition === 'clear_night' || condition === 'cloudy_night';
  const cloudy = condition === 'cloudy' || condition === 'cloudy_night';

  return (
    <div className={`weather-sky${night ? ' weather-sky--night' : ''}${cloudy ? ' weather-sky--cloudy' : ''}`}>
      <div className="weather-sky__light" />
      <div className="weather-sky__orb" />
      <div className="weather-sky__clouds weather-sky__clouds--far" />
      <div className="weather-sky__clouds weather-sky__clouds--middle" />
      <div className="weather-sky__clouds weather-sky__clouds--near" />
      <div className="weather-sky__haze" />
    </div>
  );
}
