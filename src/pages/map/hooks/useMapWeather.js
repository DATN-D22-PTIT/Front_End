import { useEffect, useMemo, useRef, useState } from 'react';
import { mapApi } from '@/services/mapApi';
import { MAP_WEATHER_REFRESH_MS } from '../constants/mapConfig';

const toByCode = (values) => Object.fromEntries((values || []).map((v) => [v.code, v]));

/** Tự gọi lại fn định kỳ, hủy request cũ khi đổi tham số hoặc rời trang. */
function usePolling(fn, deps) {
  const [state, setState] = useState({ data: null, error: null, loading: true });

  useEffect(() => {
    let controller;
    let active = true;
    const run = () => {
      controller?.abort();
      controller = new AbortController();
      setState((s) => ({ ...s, loading: true }));
      fn(controller.signal)
        .then((data) => active && setState({ data, error: null, loading: false }))
        .catch((error) => {
          if (!active || error?.code === 'ERR_CANCELED') return;
          setState((s) => ({ data: s.data, error, loading: false }));
        });
    };
    run();
    const id = setInterval(run, MAP_WEATHER_REFRESH_MS);
    return () => {
      active = false;
      clearInterval(id);
      controller?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return state;
}

/** Giá trị lớp đang chọn theo tỉnh: { data: {layer, unit, observedAt, stale, values}, byCode }. */
export function useProvinceLayerWeather(layerKey) {
  const state = usePolling((signal) => mapApi.getLayerWeather({ layer: layerKey, level: 'province', signal }), [layerKey]);
  const [byCode, setByCode] = useState({});
  useEffect(() => {
    // giữ số liệu lớp cũ cho tới khi lớp mới về, tránh bản đồ nhấp nháy xám
    if (state.error && !state.loading) setByCode({}); // trang bản đồ tự lấy từ /weather/all thay thế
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
 * Giá trị lớp theo xã cho các tỉnh đang hiển thị ở mức xã. Mỗi cặp (lớp, tỉnh) tải một lần,
 * hết hạn sau MAP_WEATHER_REFRESH_MS. Trả về { byCode: {mãXã: value}, version }.
 */
export function useCommuneLayerWeather(layerKey, provinceCodes) {
  const cache = useRef(new Map()); // key -> { at, byCode }
  const pending = useRef(new Set());
  const [version, setVersion] = useState(0);

  const key = provinceCodes.join(',');
  useEffect(() => {
    const now = Date.now();
    provinceCodes.forEach((pc) => {
      const k = `${layerKey}:${pc}`;
      const hit = cache.current.get(k);
      if ((hit && now - hit.at < MAP_WEATHER_REFRESH_MS) || pending.current.has(k)) return;
      pending.current.add(k);
      mapApi
        .getLayerWeather({ layer: layerKey, level: 'commune', province: pc })
        .then((data) => cache.current.set(k, { at: Date.now(), byCode: toByCode(data?.values) }))
        .catch(() => cache.current.set(k, { at: Date.now() - MAP_WEATHER_REFRESH_MS + 60_000, byCode: hit?.byCode || {} })) // thử lại sau 1 phút
        .finally(() => {
          pending.current.delete(k);
          setVersion((x) => x + 1);
        });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layerKey, key]);

  const byCode = useMemo(() => {
    const out = {};
    provinceCodes.forEach((pc) => Object.assign(out, cache.current.get(`${layerKey}:${pc}`)?.byCode));
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layerKey, key, version]);

  return { byCode, version };
}
