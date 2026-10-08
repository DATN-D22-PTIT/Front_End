import { useEffect, useMemo, useRef, useState } from 'react';
import { mapApi } from '@/services/mapApi';
import { FORECAST_CACHE, MAP_WEATHER_REFRESH_MS } from '../constants/mapConfig';
import { createRequestCache } from '../utils/requestCache';
import { usePolling } from './usePolling';

const toByCode = (values) => Object.fromEntries((values || []).map((v) => [v.code, v]));

// Giá trị lớp theo tỉnh tại các giờ dự báo: phát lại thanh thời gian không tải lại (giữ suốt phiên, có hạn).
const forecastCache = createRequestCache(FORECAST_CACHE);

/**
 * Giá trị lớp đang chọn theo tỉnh: { data: {layer, unit, observedAt, time, stale, values}, byCode }.
 * time: giờ dự báo ISO của thanh thời gian (null = hiện tại, số liệu 15 phút). Đổi giờ thì giữ giá trị giờ cũ tới khi giờ
 * mới về (bản đồ không nhấp nháy khi phát).
 */
export function useProvinceLayerWeather(layerKey, time = null) {
  const state = usePolling(
    (signal) =>
      time
        ? forecastCache.fetch(
            `${layerKey}|${time}`,
            (s) => mapApi.getLayerWeather({ layer: layerKey, level: 'province', time, signal: s }),
            signal,
          )
        : mapApi.getLayerWeather({ layer: layerKey, level: 'province', signal }),
    [layerKey, time],
  );
  const [byCode, setByCode] = useState({});
  useEffect(() => {
    // giữ số liệu lớp cũ cho tới khi lớp mới về, tránh bản đồ nhấp nháy xám
    if (state.error && !state.loading) setByCode({}); // trang bản đồ tự lấy từ /weather/all thay thế (giờ hiện tại)
    else if (state.data?.layer === layerKey || (state.data && !state.data.layer)) setByCode(toByCode(state.data.values));
  }, [state.data, state.error, state.loading, layerKey]);
  return { ...state, byCode };
}

/** Toàn bộ chỉ số hiện tại của 34 tỉnh (popup): { data: {observedAt, stale, values}, byCode: {code: metrics} }. */
export function useAllProvinceWeather() {
  const state = usePolling((signal) => mapApi.getAllWeather({ signal }), []);
  const byCode = useMemo(
    () => Object.fromEntries((state.data?.values || []).map((v) => [v.code, v.metrics || {}])),
    [state.data],
  );
  return { ...state, byCode };
}

/**
 * Giá trị lớp theo xã cho các tỉnh đang hiển thị ở mức xã. Mỗi bộ (lớp, giờ, tỉnh) tải một lần,
 * hết hạn sau MAP_WEATHER_REFRESH_MS. time: giờ dự báo ISO (null = hiện tại). Trong lúc tải giờ mới, xã giữ giá trị
 * của giờ vừa hiển thị (không nhấp nháy xám khi phát thanh thời gian). Trả về { byCode: {mãXã: value}, version }.
 */
export function useCommuneLayerWeather(layerKey, provinceCodes, time = null) {
  const cache = useRef(new Map()); // key -> { at, byCode }
  const pending = useRef(new Set());
  const lastShown = useRef(new Map()); // `${layer}:${tỉnh}` -> byCode vừa hiển thị
  const [version, setVersion] = useState(0);

  const key = provinceCodes.join(',');
  const slot = time || 'now';
  useEffect(() => {
    const now = Date.now();
    provinceCodes.forEach((pc) => {
      const k = `${layerKey}:${slot}:${pc}`;
      const hit = cache.current.get(k);
      if ((hit && now - hit.at < MAP_WEATHER_REFRESH_MS) || pending.current.has(k)) return;
      pending.current.add(k);
      mapApi
        .getLayerWeather({ layer: layerKey, level: 'commune', province: pc, time: time || undefined })
        .then((data) => cache.current.set(k, { at: Date.now(), byCode: toByCode(data?.values) }))
        .catch(() => cache.current.set(k, { at: Date.now() - MAP_WEATHER_REFRESH_MS + 60_000, byCode: hit?.byCode || {} })) // thử lại sau 1 phút
        .finally(() => {
          pending.current.delete(k);
          setVersion((x) => x + 1);
        });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layerKey, key, slot]);

  const byCode = useMemo(() => {
    const out = {};
    provinceCodes.forEach((pc) => {
      const own = cache.current.get(`${layerKey}:${slot}:${pc}`)?.byCode;
      if (own) lastShown.current.set(`${layerKey}:${pc}`, own);
      Object.assign(out, own || lastShown.current.get(`${layerKey}:${pc}`));
    });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layerKey, key, slot, version]);

  return { byCode, version };
}
