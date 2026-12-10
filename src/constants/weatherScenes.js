/** Lớp PNG trong suốt và mức hiệu ứng dùng chung cho trang Dự báo. */
export const WEATHER_SCENES = {
  sky: { clouds: '/images/weather/cloud-bank-realistic.png', sun: true },
  sunrise: { clouds: '/images/weather/sunrise-clouds.png', sun: true },
  sunset: { clouds: '/images/weather/sunset-clouds.png', sun: true },
  fog: { clouds: '/images/weather/fog-bank.png', mist: true },
  lightRain: { clouds: '/images/weather/rain-clouds.png', rain: 'light' },
  heavyRain: { clouds: '/images/weather/rain-clouds.png', rain: 'heavy', mist: true },
  thunderStorms: { clouds: '/images/weather/storm-clouds.png', rain: 'heavy', mist: true, lightning: true },
  lightningStorms: { clouds: '/images/weather/storm-clouds.png', rain: 'heavy', mist: true, lightning: true },
};

export const RAIN_PARTICLES = {
  light: { density: 0.00012, min: 35, max: 110, speed: 430, length: 13, alpha: 0.2 },
  heavy: { density: 0.0003, min: 80, max: 260, speed: 740, length: 24, alpha: 0.3 },
};
