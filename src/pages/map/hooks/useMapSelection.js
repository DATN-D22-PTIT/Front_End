import { useCallback, useRef, useState } from 'react';
import { geoApi } from '@/services/geoApi';
import { useToast } from '@/hooks/useToast';
import { VIETNAM_BOUNDS, afterMove, bboxBounds } from '@/pages/map/utils/mapView';
import { geoErrorMessage, localPlaceInfo, withItemCodes } from '@/pages/map/utils/placeInfo';

/**
 * Đối tượng đang chọn trên bản đồ (tỉnh/xã, địa điểm tìm kiếm, vị trí của tôi) và các hành động tạo ra nó.
 * `ctx` = { geojson, provinceByCode, allWeather }: dùng để suy ra thông tin gần đúng khi service1 không phản hồi.
 */
export function useMapSelection(map, ctx) {
  const toast = useToast();
  const [selection, setSelection] = useState(null);
  const [pin, setPin] = useState(null); // ghim kết quả tìm kiếm gần nhất
  const [myLocation, setMyLocation] = useState(null);
  const [locating, setLocating] = useState(false);
  const requestId = useRef(0);

  // Mỗi yêu cầu mới có token riêng: phản hồi muộn của yêu cầu cũ không ghi đè lựa chọn hiện tại.
  const nextToken = () => {
    requestId.current += 1;
    return requestId.current;
  };
  const updateSelection = (token, patch) => setSelection((s) => (s && s.token === token ? { ...s, ...patch } : s));

  /** Mở popup sau khi bay xong để autoPan tính đúng khoảng trống dưới thanh tìm kiếm. */
  const openAfterMove = (token, sel) =>
    afterMove(map, () => {
      if (requestId.current === token) setSelection((s) => s || sel);
    });

  const selectProvince = useCallback((feature, latlng) => {
    setSelection({ kind: 'province', token: `p${feature.properties.code}-${latlng.lat}`, code: feature.properties.code, latlng });
  }, []);

  const selectCommune = useCallback((feature, latlng) => {
    const p = feature.properties;
    setSelection({
      kind: 'province',
      token: `c${p.code}-${latlng.lat}`,
      code: p.provinceCode || p.code.slice(0, 2),
      commune: { code: p.code, name: p.name, fullName: p.fullName, unitType: p.unitType },
      latlng,
    });
  }, []);

  const pickSearchResult = (item) => {
    if (!item || !map) return;
    const lat = Number(item.lat);
    const lon = Number(item.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
    const bounds = bboxBounds(item.bbox);
    if (bounds && (item.type === 'PROVINCE' || item.type === 'COMMUNE')) {
      map.flyToBounds(bounds, { padding: [48, 48], maxZoom: item.type === 'PROVINCE' ? 9 : 14, duration: 0.9 });
    } else {
      map.flyTo([lat, lon], 15, { duration: 0.9 });
    }
    const token = nextToken();
    const sel = { kind: 'place', token, latlng: { lat, lng: lon }, title: item.name, subtitle: item.subtitle, info: null, loading: true };
    setPin(sel);
    setSelection(null);
    openAfterMove(token, sel);
    const done = (info) => {
      updateSelection(token, { info, loading: false });
      setPin((p) => (p?.token === token ? { ...p, info, loading: false } : p));
      sel.info = info;
      sel.loading = false;
    };
    geoApi
      .reverse(lat, lon)
      .then((info) => done(withItemCodes(ctx, info, item)))
      .catch(() => done(withItemCodes(ctx, localPlaceInfo(ctx, lat, lon), item)));
  };

  const onPosition = ({ coords }) => {
    const { latitude: lat, longitude: lon, accuracy } = coords;
    setLocating(false);
    setMyLocation({ lat, lon, accuracy });
    map?.flyTo([lat, lon], 13, { duration: 0.9 });
    const token = nextToken();
    const sel = { kind: 'location', token, latlng: { lat, lng: lon }, accuracy, info: null, loading: true };
    setSelection(null);
    openAfterMove(token, sel);
    const done = (info) => {
      updateSelection(token, { info, loading: false });
      sel.info = info;
      sel.loading = false;
    };
    geoApi
      .myLocation({ lat, lon, accuracy: accuracy != null ? Math.round(accuracy) : undefined, source: 'GPS' })
      .then((info) => {
        done(info);
        if (info?.insideVietnam === false) toast.info('Vị trí của bạn nằm ngoài lãnh thổ Việt Nam');
      })
      .catch(() => {
        done(localPlaceInfo(ctx, lat, lon));
        toast.warn('Không kết nối được máy chủ, đang hiển thị thông tin gần đúng theo ranh giới tỉnh.');
      });
  };

  const locate = async () => {
    if (!window.isSecureContext) {
      toast.warn('Trình duyệt chỉ cho phép định vị trên kết nối bảo mật (HTTPS hoặc localhost). Hãy mở trang qua HTTPS.', 'Không thể định vị');
      return;
    }
    if (!navigator.geolocation) {
      toast.warn('Trình duyệt không hỗ trợ định vị');
      return;
    }
    let state;
    try {
      state = (await navigator.permissions?.query({ name: 'geolocation' }))?.state;
    } catch {
      state = undefined;
    }
    if (state === 'denied') {
      toast.warn(geoErrorMessage({ code: 1 }), 'Quyền vị trí đang bị chặn');
      return;
    }
    if (state !== 'granted') {
      toast.info('Trình duyệt sẽ hỏi quyền truy cập vị trí. Vị trí chỉ dùng để hiển thị thời tiết nơi bạn đang đứng.', 'Cần quyền vị trí');
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      onPosition,
      (err) => {
        setLocating(false);
        toast.warn(geoErrorMessage(err), 'Không lấy được vị trí');
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  };

  const resetView = () => {
    setSelection(null);
    map?.flyToBounds(VIETNAM_BOUNDS, { duration: 0.8 });
  };

  return {
    selection,
    setSelection,
    pin,
    myLocation,
    locating,
    selectProvince,
    selectCommune,
    pickSearchResult,
    locate,
    resetView,
  };
}
