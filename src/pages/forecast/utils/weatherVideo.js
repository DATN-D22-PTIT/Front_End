// Video assets currently live in public/video (singular).
export const weatherVideos = {
  sunrise: '/video/sunrise.mp4',
  sunset: '/video/sunset.mp4',
  partlyCloudy: '/video/partly_cloudy.mp4',
  lightRain: '/video/light-rain.mp4',
  heavyRain: '/video/heavy-rain.mp4',
  thunderStorms: '/video/thunder-storms.mp4',
  lightningStorms: '/video/lightning-storms.mp4',
  fog: '/video/fog.mp4',
};

export function videoForWeather(weather, time) {
  if (!weather?.condition) return null;

  const hour = time instanceof Date && !Number.isNaN(time.getTime()) ? time.getHours() : null;
  const isDay = weather.isDay ?? (hour == null || (hour >= 6 && hour < 18));

  if (weather.condition === 'storm') {
    return weather.thunderRisk === 'HIGH' || weather.thunderRisk === 'VERY_HIGH'
      ? weatherVideos.lightningStorms
      : weatherVideos.thunderStorms;
  }
  if (weather.condition === 'rain') {
    return (weather.precipitation ?? 0) >= 2.5 ? weatherVideos.heavyRain : weatherVideos.lightRain;
  }
  if (weather.weatherCode === 'FOG') return weatherVideos.fog;
  if (isDay && hour != null && hour >= 17 && hour < 19) return weatherVideos.sunset;
  if (isDay && hour != null && hour >= 5 && hour < 8) return weatherVideos.sunrise;
  return weatherVideos.partlyCloudy;
}
