/** Ưu tiên hiện tượng thời tiết trước màu trời theo giờ. */
export function sceneForWeather(weather, time) {
  if (!weather?.condition) return null;

  const date = time instanceof Date ? time : time ? new Date(time) : null;
  const hour = date && !Number.isNaN(date.getTime()) ? date.getHours() : null;
  const nightCondition = weather.condition.endsWith('_night');
  const isDay = weather.isDay ?? (!nightCondition && (hour == null || (hour >= 6 && hour < 18)));
  let kind = 'sky';

  if (weather.condition === 'storm') {
    kind = weather.thunderRisk === 'HIGH' || weather.thunderRisk === 'VERY_HIGH'
      ? 'lightningStorms' : 'thunderStorms';
  } else if (weather.condition === 'rain') {
    kind = (weather.precipitation ?? 0) >= 2.5 ? 'heavyRain' : 'lightRain';
  } else if (weather.weatherCode === 'FOG') {
    kind = 'fog';
  } else if (isDay && hour != null && hour >= 17 && hour < 19) {
    kind = 'sunset';
  } else if (isDay && hour != null && hour >= 5 && hour < 8) {
    kind = 'sunrise';
  }

  return { kind, night: !isDay };
}
