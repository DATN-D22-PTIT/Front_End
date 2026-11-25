import { useEffect, useRef } from 'react';
import { RAIN_PARTICLES } from '@/constants/weatherScenes';

/** Mưa trang trí bằng canvas: giới hạn số hạt, dừng khi tab ẩn hoặc giảm chuyển động. */
export default function WeatherRain({ intensity }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    if (!context) return undefined;
    const settings = RAIN_PARTICLES[intensity];
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0;
    let height = 0;
    let drops = [];
    let frame = 0;
    let previous = 0;

    const resetDrop = (drop, initial = false) => {
      drop.x = Math.random() * (width + 180);
      drop.y = initial ? Math.random() * height : -40 - Math.random() * 100;
      drop.depth = 0.35 + Math.random() * 0.65;
      return drop;
    };
    const draw = (delta) => {
      context.clearRect(0, 0, width, height);
      context.lineCap = 'round';
      for (const drop of drops) {
        const speed = settings.speed * drop.depth;
        drop.x -= speed * 0.16 * delta;
        drop.y += speed * delta;
        if (drop.y > height + 40 || drop.x < -40) resetDrop(drop);
        const length = settings.length * drop.depth;
        context.strokeStyle = `rgba(215,230,242,${settings.alpha * drop.depth})`;
        context.lineWidth = drop.depth > 0.8 ? 1.2 : 0.65;
        context.beginPath();
        context.moveTo(drop.x, drop.y);
        context.lineTo(drop.x - length * 0.16, drop.y + length);
        context.stroke();
      }
    };
    const tick = (now) => {
      if (now - previous >= 1000 / 30) {
        draw(previous ? Math.min((now - previous) / 1000, 0.05) : 0);
        previous = now;
      }
      frame = requestAnimationFrame(tick);
    };
    const syncPlayback = () => {
      cancelAnimationFrame(frame);
      previous = 0;
      if (!motion.matches && !document.hidden) frame = requestAnimationFrame(tick);
      else draw(0);
    };
    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      width = bounds.width;
      height = bounds.height;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.min(settings.max, Math.max(settings.min, Math.round(width * height * settings.density)));
      drops = Array.from({ length: count }, () => resetDrop({}, true));
      draw(0);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    syncPlayback();
    motion.addEventListener('change', syncPlayback);
    document.addEventListener('visibilitychange', syncPlayback);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      motion.removeEventListener('change', syncPlayback);
      document.removeEventListener('visibilitychange', syncPlayback);
    };
  }, [intensity]);

  return <canvas className="weather-sky__rain" ref={canvasRef} aria-hidden="true" />;
}
