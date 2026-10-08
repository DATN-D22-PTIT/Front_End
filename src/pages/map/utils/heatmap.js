import { colorFor } from '@/constants/mapLayers';
import { HEATMAP } from '../constants/mapConfig';

/**
 * Raster bản đồ nhiệt (UC1.5) từ giá trị các điểm lưới thời tiết:
 * 1. nội suy IDW (Shepard cải tiến, chỉ lấy điểm trong RADIUS_DEGREES) trên lưới thô ~0,05° (CELL_PX px ảnh cuối),
 *    chỉ ở các ô thuộc đất liền / đảo (mặt nạ ranh giới tỉnh, nới thêm 2 ô), chia nhỏ theo thời gian rảnh của trình duyệt;
 * 2. tô màu bằng thang màu của lớp (colorFor - trùng chú giải và lớp tỉnh);
 * 3. phóng ảnh thô lên kích thước cuối (trình duyệt làm mượt) và cắt theo đa giác 34 tỉnh, gồm các đảo Hoàng Sa / Trường Sa.
 * Trục dọc của ảnh theo y Web Mercator (L.ImageOverlay kéo giãn tuyến tính trong hệ chiếu của bản đồ), nên ảnh khớp ranh
 * giới ở mọi mức zoom.
 */

const RAD = Math.PI / 180;
const LUT_SIZE = 256;
/** Nới vùng tính quanh mặt nạ (ô thô): mép ảnh sau khi làm mượt vẫn đủ màu tới đường cắt. */
const EDGE_CELLS = 2;

const mercatorY = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2));
const latOfMercatorY = (y) => (2 * Math.atan(Math.exp(y)) - Math.PI / 2) / RAD;

/** Khung ảnh phủ bounds [[nam, tây], [bắc, đông]]: kích thước ảnh cuối, đổi lon/lat <-> tọa độ chuẩn hóa [0, 1]. */
function rasterFrame(bounds) {
  const [[south, west], [north, east]] = bounds;
  const top = mercatorY(north);
  const bottom = mercatorY(south);
  const width = Math.round((east - west) * HEATMAP.PX_PER_DEGREE);
  return {
    width,
    height: Math.round((width * (top - bottom)) / ((east - west) * RAD)),
    u: (lon) => (lon - west) / (east - west),
    v: (lat) => (top - mercatorY(lat)) / (top - bottom),
    lon: (u) => west + u * (east - west),
    lat: (v) => latOfMercatorY(top - v * (top - bottom)),
  };
}

/** Danh sách đa giác (mảng vòng [lon, lat]) của Polygon / MultiPolygon. */
const polygonsOf = (geometry) =>
  geometry?.type === 'Polygon' ? [geometry.coordinates] : geometry?.type === 'MultiPolygon' ? geometry.coordinates : [];

/** Mỗi tỉnh một Path2D trong tọa độ chuẩn hóa (vẽ lại được ở mọi kích thước canvas bằng setTransform). */
function landPaths(geojson, frame) {
  return (geojson?.features || []).map((f) => {
    const path = new Path2D();
    polygonsOf(f.geometry).forEach((rings) =>
      rings.forEach((ring) => {
        ring.forEach(([lon, lat], i) => {
          if (i === 0) path.moveTo(frame.u(lon), frame.v(lat));
          else path.lineTo(frame.u(lon), frame.v(lat));
        });
        path.closePath();
      }),
    );
    return path;
  });
}

/** Tô mặt nạ đất liền + đảo lên canvas w × h (evenodd như Leaflet: chừa lỗ của đa giác). */
function fillLand(ctx, paths, w, h) {
  ctx.save();
  ctx.setTransform(w, 0, 0, h, 0, 0);
  ctx.fillStyle = '#000';
  paths.forEach((p) => ctx.fill(p, 'evenodd'));
  ctx.restore();
}

/**
 * Ô thô cần tính: thuộc mặt nạ hoặc chứa một đỉnh đa giác (đảo nhỏ hơn một ô vẫn có màu), nới thêm EDGE_CELLS ô.
 * alpha: dữ liệu RGBA của mặt nạ cw × ch.
 */
function cellsToPaint(alpha, geojson, frame, cw, ch) {
  const hit = new Uint8Array(cw * ch);
  for (let p = 0; p < hit.length; p++) if (alpha[p * 4 + 3]) hit[p] = 1;
  (geojson?.features || []).forEach((f) =>
    polygonsOf(f.geometry).forEach((rings) =>
      rings.forEach((ring) =>
        ring.forEach(([lon, lat]) => {
          const i = Math.floor(frame.u(lon) * cw);
          const j = Math.floor(frame.v(lat) * ch);
          if (i >= 0 && j >= 0 && i < cw && j < ch) hit[j * cw + i] = 1;
        }),
      ),
    ),
  );
  const need = new Uint8Array(cw * ch);
  for (let j = 0; j < ch; j++) {
    for (let i = 0; i < cw; i++) {
      if (!hit[j * cw + i]) continue;
      for (let y = Math.max(0, j - EDGE_CELLS); y <= Math.min(ch - 1, j + EDGE_CELLS); y++) {
        need.fill(1, y * cw + Math.max(0, i - EDGE_CELLS), y * cw + Math.min(cw - 1, i + EDGE_CELLS) + 1);
      }
    }
  }
  return need;
}

/**
 * Nội suy IDW kiểu Shepard cải tiến: trọng số ((R - d) / (R·d))² với điểm trong bán kính R (độ, kinh độ nhân cos vĩ độ);
 * không có điểm nào trong R (vd. đảo xa bờ) thì lấy điểm gần nhất. Trả về rowAt(lat) => (lon) => giá trị, mỗi hàng chỉ xét
 * các điểm trong dải vĩ độ ±R.
 */
function makeInterpolator(points, radius) {
  const n = points.length;
  const pLat = Float64Array.from(points, (p) => p.lat);
  const pLon = Float64Array.from(points, (p) => p.lon);
  const pVal = Float64Array.from(points, (p) => p.value);
  const r2 = radius * radius;
  return (lat) => {
    const k = Math.cos(lat * RAD);
    const near = [];
    for (let i = 0; i < n; i++) if (Math.abs(pLat[i] - lat) < radius) near.push(i);
    return (lon) => {
      let sw = 0;
      let swv = 0;
      for (const i of near) {
        const dx = (lon - pLon[i]) * k;
        const dy = lat - pLat[i];
        const d2 = dx * dx + dy * dy;
        if (d2 >= r2) continue;
        if (d2 < 1e-12) return pVal[i];
        const d = Math.sqrt(d2);
        const w = ((radius - d) / (radius * d)) ** 2;
        sw += w;
        swv += w * pVal[i];
      }
      if (sw > 0) return swv / sw;
      let best = Infinity;
      let value = NaN;
      for (let i = 0; i < n; i++) {
        const dx = (lon - pLon[i]) * k;
        const dy = lat - pLat[i];
        const d2 = dx * dx + dy * dy;
        if (d2 < best) {
          best = d2;
          value = pVal[i];
        }
      }
      return value;
    };
  };
}

/** colorFor trả '#rrggbb' hoặc 'rgb(r,g,b)'. */
const rgbOf = (color) =>
  color.startsWith('#')
    ? [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))
    : (color.match(/\d+(\.\d+)?/g) || [0, 0, 0]).slice(0, 3).map(Number);

/** Bảng LUT_SIZE màu [r, g, b] trải đều thang màu của lớp (lấy từ colorFor), index(v) -> vị trí màu trong bảng. */
function colorScale(layer) {
  const min = layer.stops[0][0];
  const span = layer.stops[layer.stops.length - 1][0] - min || 1;
  const lut = new Uint8ClampedArray(LUT_SIZE * 3);
  for (let k = 0; k < LUT_SIZE; k++) lut.set(rgbOf(colorFor(layer, min + (span * k) / (LUT_SIZE - 1))), k * 3);
  const index = (v) => {
    const t = (v - min) / span;
    if (!(t > 0)) return 0;
    return t >= 1 ? LUT_SIZE - 1 : Math.round(t * (LUT_SIZE - 1));
  };
  return { lut, index };
}

function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

const hasIdle = () => typeof window.requestIdleCallback === 'function';
const requestIdle = (cb) => (hasIdle() ? window.requestIdleCallback(cb, { timeout: 120 }) : window.setTimeout(cb, 16));
const cancelIdle = (id) => (hasIdle() ? window.cancelIdleCallback(id) : window.clearTimeout(id));

/**
 * Khóa nội dung của lần vẽ: cùng lớp, cùng thời điểm, cùng giá trị và thang màu thì không vẽ lại
 * (lần tải lại định kỳ trả cùng dữ liệu). null: không có gì để vẽ.
 */
export function heatmapSignature(grid, layer) {
  const points = grid?.points;
  if (!layer?.stops?.length || !Array.isArray(points) || points.length === 0) return null;
  let sum = 0;
  points.forEach((p, i) => {
    sum += (i + 1) * (Number(p.value) || 0) + p.lat * 7 + p.lon;
  });
  // time: giờ dự báo đang hiển thị (thanh thời gian), các giờ khác nhau luôn vẽ lại.
  return `${grid.layer}|${grid.observedAt}|${grid.time ?? ''}|${points.length}|${sum.toFixed(4)}|${JSON.stringify(layer.stops)}`;
}

/**
 * Vẽ bản đồ nhiệt thành ảnh PNG phủ bounds. Việc tính chia thành nhiều lượt nhỏ (tối đa HEATMAP.SLICE_MS mỗi lượt) trong
 * requestIdleCallback (không có thì setTimeout), mã hóa ảnh bằng canvas.toBlob (bất đồng bộ).
 *
 * @param points  [{ lat, lon, value }] (điểm thiếu giá trị bị bỏ qua)
 * @param layer   lớp có stops (thang màu)
 * @param geojson ranh giới tỉnh (FeatureCollection Polygon / MultiPolygon) dùng làm mặt nạ cắt
 * @param bounds  [[nam, tây], [bắc, đông]] - cùng khung với L.ImageOverlay
 * @returns { promise: Promise<Blob | null>, cancel() } - null khi không có gì để vẽ
 */
export function renderHeatmap({ points, layer, geojson, bounds }) {
  let cancelled = false;
  let handle = null;

  const promise = new Promise((resolve, reject) => {
    const pts = (points || []).filter((p) => Number.isFinite(p?.lat) && Number.isFinite(p?.lon) && Number.isFinite(p?.value));
    if (pts.length === 0 || !layer?.stops?.length || !geojson?.features?.length) {
      resolve(null);
      return;
    }
    const frame = rasterFrame(bounds);
    let paths;
    let cw;
    let ch;
    let coarse;
    let coarseCtx;
    let image;
    let need;
    let colors;
    let rowAt;
    let row = 0;

    const guard = (fn) => () => {
      handle = null;
      if (cancelled) return;
      try {
        fn();
      } catch (err) {
        reject(err);
      }
    };

    // Lượt 3: phóng ảnh thô lên kích thước cuối, giữ phần trong ranh giới (source-in), mã hóa PNG.
    const compose = guard(() => {
      const out = createCanvas(frame.width, frame.height);
      const ctx = out.getContext('2d');
      fillLand(ctx, paths, out.width, out.height);
      ctx.globalCompositeOperation = 'source-in';
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(coarse, 0, 0, out.width, out.height);
      out.toBlob((blob) => resolve(cancelled ? null : blob), 'image/png');
    });

    // Lượt 2..n: nội suy + tô màu từng hàng ô thô, mỗi lượt tối đa SLICE_MS.
    const paint = guard(() => {
      const until = performance.now() + HEATMAP.SLICE_MS;
      const data = image.data;
      do {
        const at = rowAt(frame.lat((row + 0.5) / ch));
        for (let i = 0, p = row * cw; i < cw; i++, p++) {
          if (!need[p]) continue;
          const c = colors.index(at(frame.lon((i + 0.5) / cw))) * 3;
          const o = p * 4;
          data[o] = colors.lut[c];
          data[o + 1] = colors.lut[c + 1];
          data[o + 2] = colors.lut[c + 2];
          data[o + 3] = 255;
        }
        row += 1;
      } while (row < ch && performance.now() < until);
      if (row < ch) {
        handle = requestIdle(paint);
      } else {
        coarseCtx.putImageData(image, 0, 0);
        handle = requestIdle(compose);
      }
    });

    // Lượt 1: mặt nạ ranh giới trên lưới thô, danh sách ô cần tính, bảng màu, bộ nội suy.
    const prepare = guard(() => {
      paths = landPaths(geojson, frame);
      cw = Math.ceil(frame.width / HEATMAP.CELL_PX);
      ch = Math.ceil(frame.height / HEATMAP.CELL_PX);
      coarse = createCanvas(cw, ch);
      coarseCtx = coarse.getContext('2d', { willReadFrequently: true });
      fillLand(coarseCtx, paths, cw, ch);
      need = cellsToPaint(coarseCtx.getImageData(0, 0, cw, ch).data, geojson, frame, cw, ch);
      coarseCtx.clearRect(0, 0, cw, ch);
      image = coarseCtx.createImageData(cw, ch);
      colors = colorScale(layer);
      rowAt = makeInterpolator(pts, HEATMAP.RADIUS_DEGREES);
      handle = requestIdle(paint);
    });

    handle = requestIdle(prepare);
  });

  return {
    promise,
    cancel: () => {
      cancelled = true;
      if (handle != null) cancelIdle(handle);
      handle = null;
    },
  };
}
