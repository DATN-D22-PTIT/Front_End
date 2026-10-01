import { useEffect, useMemo, useRef, useState } from 'react';
import './LineChart.css';

/**
 * Biểu đồ đường SVG gọn nhẹ, đổi màu theo theme (không cần thư viện biểu đồ).
 *
 * @param labels  nhãn trục X
 * @param series  [{ key, label, color, values, unit, dashed? }]
 * @param bars    tùy chọn: { label, color, values, max, unit } - cột mờ phía dưới (vd. xác suất mưa)
 */
export default function LineChart({ labels, series, bars, height = 220, yUnit = '' }) {
  const wrapRef = useRef(null);
  const [hover, setHover] = useState(null);
  const [W, setW] = useState(800);

  // Vẽ theo đúng chiều rộng thật của khung để chữ không bị kéo méo.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => setW(Math.max(280, Math.round(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = height;
  const pad = { top: 16, right: 16, bottom: 28, left: 36 };
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;

  const { min, max, ticks } = useMemo(() => {
    const all = series.flatMap((s) => s.values);
    let lo = Math.floor(Math.min(...all) - 1);
    let hi = Math.ceil(Math.max(...all) + 1);
    if (hi - lo < 4) hi = lo + 4;
    const step = Math.max(1, Math.ceil((hi - lo) / 4));
    lo = Math.floor(lo / step) * step;
    hi = lo + step * 4;
    return { min: lo, max: hi, ticks: Array.from({ length: 5 }, (_, i) => lo + i * step) };
  }, [series]);

  const n = labels.length;
  const x = (i) => pad.left + (n === 1 ? innerW / 2 : (i / (n - 1)) * innerW);
  const y = (v) => pad.top + innerH - ((v - min) / (max - min)) * innerH;

  const path = (values) =>
    values
      .map((v, i) => {
        if (i === 0) return `M${x(i)},${y(v)}`;
        // Đường cong mượt (cubic bezier theo điểm giữa)
        const px = x(i - 1);
        const py = y(values[i - 1]);
        const cx = (px + x(i)) / 2;
        return `C${cx},${py} ${cx},${y(v)} ${x(i)},${y(v)}`;
      })
      .join(' ');

  const onMove = (e) => {
    const rect = wrapRef.current.getBoundingClientRect();
    const rel = ((e.clientX - rect.left) / rect.width) * W;
    const i = Math.round(((rel - pad.left) / innerW) * (n - 1));
    setHover(i >= 0 && i < n ? i : null);
  };

  const labelEvery = Math.ceil(n / Math.max(4, Math.floor(W / 64)));

  return (
    <div className="line-chart" ref={wrapRef} onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={W - pad.right} y1={y(t)} y2={y(t)} className="line-chart__grid" />
            <text x={pad.left - 8} y={y(t) + 4} textAnchor="end" className="line-chart__axis">
              {t}
              {yUnit}
            </text>
          </g>
        ))}

        {bars &&
          bars.values.map((v, i) => {
            const bh = (v / bars.max) * innerH * 0.45;
            return (
              <rect
                key={i}
                x={x(i) - innerW / n / 3}
                y={pad.top + innerH - bh}
                width={(innerW / n / 3) * 2}
                height={bh}
                rx="3"
                fill={bars.color}
                opacity="0.22"
              />
            );
          })}

        {series.map((s) => (
          <g key={s.key}>
            <path
              d={path(s.values)}
              fill="none"
              stroke={s.color}
              strokeWidth="2.5"
              strokeDasharray={s.dashed ? '6 5' : undefined}
            />
          </g>
        ))}

        {labels.map((l, i) =>
          i % labelEvery === 0 ? (
            <text key={i} x={x(i)} y={H - 8} textAnchor="middle" className="line-chart__axis">
              {l}
            </text>
          ) : null,
        )}

        {hover != null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.top} y2={pad.top + innerH} className="line-chart__cursor" />
            {series.map((s) => (
              <circle key={s.key} cx={x(hover)} cy={y(s.values[hover])} r="4.5" fill={s.color} stroke="var(--panel)" strokeWidth="2" />
            ))}
          </g>
        )}
      </svg>

      {hover != null && (
        <div className="line-chart__tip" style={{ left: `${(x(hover) / W) * 100}%` }}>
          <div className="line-chart__tip-title">{labels[hover]}</div>
          {series.map((s) => (
            <div key={s.key} className="row gap-6px">
              <span className="line-chart__swatch" style={{ background: s.color }} />
              {s.label}: <b>{s.values[hover]}{s.unit}</b>
            </div>
          ))}
          {bars && (
            <div className="row gap-6px">
              <span className="line-chart__swatch line-chart__swatch--bars" style={{ background: bars.color }} />
              {bars.label}: <b>{bars.values[hover]}{bars.unit}</b>
            </div>
          )}
        </div>
      )}

      <div className="line-chart__legend">
        {series.map((s) => (
          <span key={s.key} className="row gap-6px">
            <span className={`line-chart__swatch ${s.dashed ? 'line-chart__swatch--dashed' : ''}`} style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
        {bars && (
          <span className="row gap-6px">
            <span className="line-chart__swatch line-chart__swatch--bars" style={{ background: bars.color }} />
            {bars.label}
          </span>
        )}
      </div>
    </div>
  );
}
