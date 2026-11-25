/** Các nền ảnh và mức hiệu ứng dùng chung cho trang Dự báo. */
export const WEATHER_SCENES = {
  sky: {},
  sunrise: { image: '/images/weather/sunrise.jpg' },
  sunset: { image: '/images/weather/sunset.jpg' },
  fog: { image: '/images/weather/fog.jpg', mist: true },
  lightRain: { image: '/images/weather/light-rain.jpg', rain: 'light' },
  heavyRain: { image: '/images/weather/heavy-rain.jpg', rain: 'heavy', mist: true },
  thunderStorms: { image: '/images/weather/storm.jpg', rain: 'heavy', mist: true, lightning: true },
  lightningStorms: { image: '/images/weather/storm.jpg', rain: 'heavy', mist: true, lightning: true },
};

export const RAIN_PARTICLES = {
  light: { density: 0.00012, min: 35, max: 110, speed: 430, length: 13, alpha: 0.2 },
  heavy: { density: 0.0003, min: 80, max: 260, speed: 740, length: 24, alpha: 0.3 },
};
