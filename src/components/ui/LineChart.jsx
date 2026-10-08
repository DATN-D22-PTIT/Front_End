import { useEffect, useMemo, useRef, useState } from 'react';
import './LineChart.css';

const isNum = (v) => v != null && v !== '' && Number.isFinite(Number(v));

/** Bước chia trục Y: khoảng nhỏ giữ bước nguyên như cũ, khoảng lớn làm tròn về 1-2-2,5-5 x 10^k (vd. AQI 0..200). */
function niceStep(raw) {
  if (raw <= 5) return Math.max(1, Math.ceil(raw));
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw && Number.isInteger(s));
  return step ?? Math.ceil(raw);
}

/** Bước chia "đẹp" cho cả số lẻ (1-2-2,5-5 x 10^k, vd. 0,25 cho ET0 mm/h), dùng khi fineScale. */
function fineStep(raw) {
  if (!(raw > 0)) return 1;
  const pow = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw - 1e-12) ?? 10 * pow;
}

/** Bỏ sai số dấu phẩy động của mốc trục (0.30000000000000004 -> 0.3). */
const cleanTick = (v) => Number(v.toFixed(6));

/** Tổng từng cột của cột chồng (bars.stack); cột không có phần nào có số liệu -> null. */
function stackTotals(stack, n) {
  return Array.from({ length: n }, (_, i) => {
    const parts = stack.map((s) => s.values[i]).filter(isNum).map(Number);
    return parts.length ? parts.reduce((a, b) => a + b, 0) : null;
  });
}

/** Các đoạn liên tục có giá trị: [[[i, v], ...], ...] (giá trị null làm đứt đường). */
function segments(values) {
  const out = [];
  let cur = [];
  values.forEach((v, i) => {
    if (isNum(v)) {
      cur.push([i, Number(v)]);
    } else if (cur.length) {
      out.push(cur);
      cur = [];
    }
  });
  if (cur.length) out.push(cur);
  return out;
}

/** Cột bo góc phía trên, đáy phẳng nằm trên đường gốc. */
function barPath(cx, top, width, height, radius = 3) {
  if (!(height > 0)) return '';
  const r = Math.min(radius, width / 2, height);
  const l = cx - width / 2;
  const rr = l + width;
  const b = top + height;
  return `M${l},${b} V${top + r} Q${l},${top} ${l + r},${top} H${rr - r} Q${rr},${top} ${rr},${top + r} V${b} Z`;
}

// Mũi tên hướng (chỉ lên trên khi góc 0), tâm tại gốc tọa độ.
const ARROW_PATH = 'M0,-6 L4.5,4.5 L0,2 L-4.5,4.5 Z';
const DIRECTION_ROW = 24;

function Arrow({ deg = 0, color }) {
  return (
    <svg viewBox="-7 -7 14 14" className="line-chart__mini-arrow" aria-hidden="true">
      <path d={ARROW_PATH} transform={`rotate(${deg})`} fill={color || 'var(--text-2)'} />
    </svg>
  );
}

/**
 * Biểu đồ đường SVG gọn nhẹ, đổi màu theo theme (không cần thư viện biểu đồ).
 * Mọi tham số mới đều tùy chọn: các chỗ đang dùng { labels, series, bars, yUnit } giữ nguyên hiển thị.
 *
 * @param labels      nhãn trục X
 * @param series      [{ key, label, color, values, unit, dashed?, area?, format? }]
 *                    - values có thể chứa null (đứt đường); area: tô nhạt phần dưới đường;
 *                      format(v): chuỗi hiển thị trong tooltip (mặc định `${v}${unit}`)
 * @param bars        tùy chọn: { label, color, values, max, unit, colors?, axis?, format? }
 *                    - mặc định: cột mờ phía dưới theo thang riêng `max` (vd. xác suất mưa)
 *                    - axis: true -> cột là dữ liệu chính, vẽ trên trục Y từ 0 (vd. UV, AQI)
 *                    - colors: màu từng cột (vd. theo mức), thiếu thì dùng color; format(v, i): chữ trong tooltip
 *                    - stack: [{ key, label, color, values, format? }] -> cột chồng trên trục Y (vd. mưa dầm + mưa rào);
 *                      khi có stack thì values (tổng) tự tính nếu bỏ trống, label / format là dòng "tổng" trong tooltip
 * @param directions  tùy chọn: { label, values, color?, format? } - hàng mũi tên dưới trục X;
 *                    values: góc (độ, chiều kim đồng hồ từ hướng Bắc) mà mũi tên chỉ tới, null = bỏ qua;
 *                    format(i): chữ trong tooltip
 * @param yDomain     tùy chọn [min, max] cố định trục Y (một đầu null = tự tính), vd. [0, 100] cho %
 * @param yFormat     tùy chọn (tick) => nhãn trục Y; mặc định `${tick}${yUnit}`
 * @param activeIndex tùy chọn: chỉ số đang chọn (vẽ con trỏ khi không rê chuột)
 * @param onHover     tùy chọn (i | null): khi rê chuột / kéo ngón tay trên biểu đồ
 * @param onSelect    tùy chọn (i): khi bấm / chạm vào biểu đồ
 * @param legend      hiện chú giải (mặc định true)
 * @param fineScale   tùy chọn: trục Y bám sát số liệu với bước lẻ (vd. 0..0,6 mm, 0..2 kPa) thay vì đệm ±1 và bước
 *                    nguyên; mặc định false (giữ cách chia cũ)
 */
export default function LineChart({
  labels,
  series = [],
  bars,
  directions,
  height = 220,
  yUnit = '',
  yDomain,
  yFormat,
  activeIndex = null,
  onHover,
  onSelect,
  legend = true,
  ariaLabel,
  fineScale = false,
}) {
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

  const dirRow = directions ? DIRECTION_ROW : 0;
  const H = height + dirRow;
  const pad = { top: 16, right: 16, bottom: 28 + dirRow, left: 36 };
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;
  const stack = bars?.stack?.length ? bars.stack : null;
  const barsOnAxis = Boolean(bars?.axis || stack);
  const barValues = useMemo(
    () => (bars ? bars.values ?? (stack ? stackTotals(stack, labels.length) : []) : []),
    [bars, stack, labels.length],
  );

  const { min, max, ticks } = useMemo(() => {
    const all = series.flatMap((s) => s.values).filter(isNum).map(Number);
    if (barsOnAxis) all.push(0, ...barValues.filter(isNum).map(Number));
    if (!all.length) all.push(0, 1);
    const [fixedLo, fixedHi] = yDomain || [];
    const dataMin = Math.min(...all);
    if (fineScale && !(isNum(fixedLo) && isNum(fixedHi))) {
      const dataMax = Math.max(...all);
      let lo = isNum(fixedLo) ? fixedLo : dataMin;
      const hiData = isNum(fixedHi) ? fixedHi : dataMax;
      const span = hiData - lo || Math.abs(hiData) || 1;
      let step = fineStep(span / 4);
      if (!isNum(fixedLo)) lo = Math.floor(lo / step) * step;
      // Lùi xuống mốc dưới làm tổng khoảng rộng hơn 4 bước -> tăng bước tới khi phủ hết số liệu.
      while (lo + step * 4 < hiData - 1e-9) step = fineStep(step * 1.01);
      const hi = isNum(fixedHi) ? fixedHi : lo + step * 4;
      const tickStep = (hi - lo) / 4;
      return { min: lo, max: hi, ticks: Array.from({ length: 5 }, (_, i) => cleanTick(lo + i * tickStep)) };
    }
    let lo = isNum(fixedLo) ? fixedLo : barsOnAxis && dataMin >= 0 ? 0 : Math.floor(dataMin - 1);
    let hi = isNum(fixedHi) ? fixedHi : Math.ceil(Math.max(...all) + 1);
    if (isNum(fixedLo) && isNum(fixedHi)) {
      const step = (hi - lo) / 4;
      return { min: lo, max: hi, ticks: Array.from({ length: 5 }, (_, i) => lo + i * step) };
    }
    if (hi - lo < 4) hi = lo + 4;
    const step = niceStep((hi - lo) / 4);
    lo = isNum(fixedLo) ? lo : Math.floor(lo / step) * step;
    hi = lo + step * 4;
    return { min: lo, max: hi, ticks: Array.from({ length: 5 }, (_, i) => lo + i * step) };
  }, [series, barValues, barsOnAxis, yDomain, fineScale]);

  const n = labels.length;
  const slot = innerW / Math.max(n, 1);
  // Cột trên trục Y: lùi nửa ô ở hai đầu để cột đầu / cuối không đè lên nhãn trục.
  const inset = barsOnAxis ? slot / 2 : 0;
  const spanW = innerW - inset * 2;
  const x = (i) => pad.left + inset + (n === 1 ? spanW / 2 : (i / (n - 1)) * spanW);
  const y = (v) => pad.top + innerH - ((v - min) / (max - min)) * innerH;
  const baseline = y(Math.max(min, 0));

  const linePath = (seg) =>
    seg
      .map(([i, v], k) => {
        if (k === 0) return `M${x(i)},${y(v)}`;
        // Đường cong mượt (cubic bezier theo điểm giữa)
        const [pi, pv] = seg[k - 1];
        const px = x(pi);
        const py = y(pv);
        const cx = (px + x(i)) / 2;
        return `C${cx},${py} ${cx},${y(v)} ${x(i)},${y(v)}`;
      })
      .join(' ');

  const areaPath = (seg) =>
    `${linePath(seg)} L${x(seg[seg.length - 1][0])},${baseline} L${x(seg[0][0])},${baseline} Z`;

  const indexAt = (e) => {
    const rect = wrapRef.current.getBoundingClientRect();
    const rel = ((e.clientX - rect.left) / rect.width) * W;
    const i = Math.round(((rel - pad.left - inset) / spanW) * (n - 1));
    return i >= 0 && i < n ? i : null;
  };

  const onMove = (e) => {
    const i = indexAt(e);
    setHover(i);
    onHover?.(i);
  };

  const onLeave = () => {
    setHover(null);
    onHover?.(null);
  };

  const onClick = (e) => {
    const i = indexAt(e);
    if (i != null) onSelect(i);
  };

  const labelEvery = Math.ceil(n / Math.max(4, Math.floor(W / 64)));
  const dirEvery = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(innerW / 20))));
  const cursor = hover ?? (activeIndex != null && activeIndex >= 0 && activeIndex < n ? activeIndex : null);
  const tipEdge = hover == null ? '' : hover < n * 0.15 ? 'line-chart__tip--start' : hover > n * 0.85 ? 'line-chart__tip--end' : '';

  const seriesValue = (s, v) => {
    if (!isNum(v)) return '-';
    return s.format ? s.format(v) : `${v}${s.unit ?? ''}`;
  };
  const barsValue = (i) => {
    const v = barValues[i];
    if (!isNum(v)) return '-';
    return bars.format ? bars.format(v, i) : `${v}${bars.unit ?? ''}`;
  };
  const stackValue = (s, i) => {
    const v = s.values[i];
    if (!isNum(v)) return '-';
    return s.format ? s.format(v, i) : `${v}${s.unit ?? bars.unit ?? ''}`;
  };
  const barColor = (i) => bars?.colors?.[i] || bars?.color;
  const barWidth = Math.max(2, slot * 0.62);

  // Cột chồng: các phần xếp từ đường gốc lên, chỉ phần trên cùng bo góc; viền màu nền tạo khe 2px giữa các phần.
  const stackBars = (i) => {
    let acc = 0;
    const parts = stack.map((s) => ({ s, v: isNum(s.values[i]) ? Number(s.values[i]) : 0 })).filter((p) => p.v > 0);
    return parts.map(({ s, v }, k) => {
      const bottom = y(Math.min(acc, max));
      acc += v;
      const top = y(Math.min(acc, max));
      const radius = k === parts.length - 1 ? 3 : 0;
      return (
        <path
          key={`${s.key}${i}`}
          d={barPath(x(i), top, barWidth, bottom - top, radius)}
          fill={s.color}
          className={`line-chart__bar line-chart__bar--stacked ${cursor === i ? 'line-chart__bar--active' : ''}`}
        />
      );
    });
  };

  return (
    <div
      className={`line-chart ${onSelect ? 'line-chart--selectable' : ''}`}
      ref={wrapRef}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      onClick={onSelect ? onClick : undefined}
    >
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={ariaLabel}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={W - pad.right} y1={y(t)} y2={y(t)} className="line-chart__grid" />
            <text x={pad.left - 8} y={y(t) + 4} textAnchor="end" className="line-chart__axis">
              {yFormat ? yFormat(t) : `${t}${yUnit}`}
            </text>
          </g>
        ))}

        {bars &&
          barValues.map((v, i) => {
            if (!isNum(v)) return null;
            if (stack) return <g key={i}>{stackBars(i)}</g>;
            if (barsOnAxis) {
              const top = y(Math.min(Number(v), max));
              return (
                <path
                  key={i}
                  d={barPath(x(i), top, barWidth, baseline - top)}
                  fill={barColor(i)}
                  className={`line-chart__bar ${cursor === i ? 'line-chart__bar--active' : ''}`}
                />
              );
            }
            const bh = (Math.min(Number(v), bars.max) / bars.max) * innerH * 0.45;
            return <path key={i} d={barPath(x(i), pad.top + innerH - bh, (slot / 3) * 2, bh)} fill={barColor(i)} opacity="0.22" />;
          })}

        {series.map((s) => {
          const segs = segments(s.values);
          return (
            <g key={s.key}>
              {s.area && segs.map((seg) => <path key={`a${seg[0][0]}`} d={areaPath(seg)} fill={s.color} className="line-chart__area" />)}
              {segs.map((seg) =>
                seg.length === 1 ? (
                  <circle key={`p${seg[0][0]}`} cx={x(seg[0][0])} cy={y(seg[0][1])} r="2.5" fill={s.color} />
                ) : (
                  <path
                    key={`l${seg[0][0]}`}
                    d={linePath(seg)}
                    fill="none"
                    stroke={s.color}
                    strokeWidth="2.5"
                    strokeDasharray={s.dashed ? '6 5' : undefined}
                  />
                ),
              )}
            </g>
          );
        })}

        {directions &&
          directions.values.map((deg, i) =>
            isNum(deg) && i % dirEvery === 0 ? (
              <path
                key={i}
                d={ARROW_PATH}
                transform={`translate(${x(i)}, ${pad.top + innerH + 14}) rotate(${Number(deg)})`}
                fill={directions.color || 'var(--text-2)'}
              />
            ) : null,
          )}

        {labels.map((l, i) =>
          i % labelEvery === 0 ? (
            <text key={i} x={x(i)} y={H - 8} textAnchor="middle" className="line-chart__axis">
              {l}
            </text>
          ) : null,
        )}

        {cursor != null && (
          <g>
            <line x1={x(cursor)} x2={x(cursor)} y1={pad.top} y2={pad.top + innerH} className="line-chart__cursor" />
            {series.map((s) =>
              isNum(s.values[cursor]) ? (
                <circle key={s.key} cx={x(cursor)} cy={y(s.values[cursor])} r="4.5" fill={s.color} stroke="var(--panel)" strokeWidth="2" />
              ) : null,
            )}
          </g>
        )}
      </svg>

      {hover != null && (
        <div className={`line-chart__tip ${tipEdge}`} style={{ left: `${(x(hover) / W) * 100}%` }}>
          <div className="line-chart__tip-title">{labels[hover]}</div>
          {series.map((s) => (
            <div key={s.key} className="row gap-6px">
              <span className="line-chart__swatch" style={{ background: s.color }} />
              {s.label}: <b>{seriesValue(s, s.values[hover])}</b>
            </div>
          ))}
          {stack &&
            stack.map((s) => (
              <div key={s.key} className="row gap-6px">
                <span className="line-chart__swatch" style={{ background: s.color }} />
                {s.label}: <b>{stackValue(s, hover)}</b>
              </div>
            ))}
          {bars && (!stack || bars.label) && (
            <div className="row gap-6px">
              {!stack && (
                <span className={`line-chart__swatch ${barsOnAxis ? '' : 'line-chart__swatch--bars'}`} style={{ background: barColor(hover) }} />
              )}
              {bars.label}: <b>{barsValue(hover)}</b>
            </div>
          )}
          {directions && isNum(directions.values[hover]) && (
            <div className="row gap-6px">
              <Arrow deg={Number(directions.values[hover])} color={directions.color} />
              {directions.label}: <b>{directions.format ? directions.format(hover) : `${Math.round(directions.values[hover])}°`}</b>
            </div>
          )}
        </div>
      )}

      {legend && (
        <div className="line-chart__legend">
          {series.map((s) => (
            <span key={s.key} className="row gap-6px">
              {/* Nét đứt: vẽ bằng currentColor = màu của đường (đặt qua color) để chú giải vẫn phân biệt được theo màu */}
              <span
                className={`line-chart__swatch ${s.dashed ? 'line-chart__swatch--dashed' : ''}`}
                style={s.dashed ? { color: s.color } : { background: s.color }}
              />
              {s.label}
            </span>
          ))}
          {stack &&
            stack.map((s) => (
              <span key={s.key} className="row gap-6px">
                <span className="line-chart__swatch line-chart__swatch--block" style={{ background: s.color }} />
                {s.label}
              </span>
            ))}
          {bars && !stack && (
            <span className="row gap-6px">
              <span className={`line-chart__swatch ${barsOnAxis ? '' : 'line-chart__swatch--bars'}`} style={{ background: bars.color }} />
              {bars.label}
            </span>
          )}
          {directions && (
            <span className="row gap-6px">
              <Arrow color={directions.color} />
              {directions.label}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
