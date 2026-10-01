import { useEffect, useState } from 'react';
import { RAIN_RADAR_REFRESH_MS } from '../constants/mapConfig';


/**
 * Khung radar mưa mới nhất của RainViewer (khung "past" cuối cùng).
 * Tile: {host}{path}/256/{z}/{x}/{y}/{color}/1_1.png (smooth=1, snow=1).
 *
 * @returns { tileUrl, time: Date | null, error }
 */
export function useRainRadar(enabled, radar) {
  const [state, setState] = useState({ tileUrl: null, time: null, error: null });
  const metadataUrl = radar?.metadataUrl;
  const color = radar?.colorScheme ?? 2;

  useEffect(() => {
    if (!enabled || !metadataUrl) return undefined;
    let controller;
    const load = () => {
      controller?.abort();
      controller = new AbortController();
      fetch(metadataUrl, { signal: controller.signal })
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then((meta) => {
          const frames = meta?.radar?.past || [];
          const last = frames[frames.length - 1];
          if (!meta?.host || !last?.path) throw new Error('No radar frame');
          setState({
            tileUrl: `${meta.host}${last.path}/256/{z}/{x}/{y}/${color}/1_1.png`,
            time: last.time ? new Date(last.time * 1000) : null,
            error: null,
          });
        })
        .catch((error) => {
          if (error.name !== 'AbortError') setState((s) => ({ ...s, error }));
        });
    };
    load();
    const id = setInterval(load, RAIN_RADAR_REFRESH_MS);
    return () => {
      clearInterval(id);
      controller?.abort();
    };
  }, [enabled, metadataUrl, color]);

  return state;
}
