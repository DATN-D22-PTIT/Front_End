import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import L from 'leaflet';
import { geoApi } from '@/services/geoApi';
import { useToast } from '@/hooks/useToast';
import { FOCUS_PROVINCE } from '../constants/mapConfig';
import { VIETNAM_BOUNDS, afterMove, bboxBounds } from '../utils/mapView';
import { geoErrorMessage, localPlaceInfo, withItemCodes } from '../utils/placeInfo';

/**
 * Đối tượng đang chọn trên bản đồ (tỉnh/xã, địa điểm tìm kiếm, vị trí của tôi) và các hành động tạo ra nó.
 * `ctx` = { geojson, provinceByCode, allWeather }: dùng để suy ra thông tin gần đúng khi service1 không phản hồi.
 */
export function useMapSelection(map, ctx) {
  const toast = useToast();
  const { t } = useTranslation('map');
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
        if (info?.insideVietnam === false) toast.info(t('location.outsideVietnam'));
      })
      .catch(() => {
        done(localPlaceInfo(ctx, lat, lon));
        toast.warn(t('location.approximate'));
      });
  };

  const locate = async () => {
    if (!window.isSecureContext) {
      toast.warn(t('location.insecure'), t('location.insecureTitle'));
      return;
    }
    if (!navigator.geolocation) {
      toast.warn(t('location.unsupported'));
      return;
    }
    let state;
    try {
      state = (await navigator.permissions?.query({ name: 'geolocation' }))?.state;
    } catch {
      state = undefined;
    }
    if (state === 'denied') {
      toast.warn(geoErrorMessage({ code: 1 }), t('location.blockedTitle'));
      return;
    }
    if (state !== 'granted') {
      toast.info(t('location.prompt'), t('location.promptTitle'));
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      onPosition,
      (err) => {
        setLocating(false);
        toast.warn(geoErrorMessage(err), t('location.failedTitle'));
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  };

  /**
   * Mở popup của một tỉnh theo mã (bảng Cảnh báo / Địa điểm của tôi, huy hiệu cảnh báo), neo tại tâm tỉnh.
   * fly = true: bay tới tỉnh trước (FOCUS_PROVINCE) rồi mở popup khi bay xong; false: mở ngay tại chỗ.
   */
  const focusProvince = (code, { fly = true } = {}) => {
    const province = ctx.provinceByCode?.[code];
    const feature = ctx.geojson?.features?.find((f) => f.properties?.code === code);
    if (!map || (!province && !feature)) return;
    const bounds = bboxBounds(province?.bbox) || (feature ? L.geoJSON(feature).getBounds() : null);
    const center =
      Number.isFinite(province?.lat) && Number.isFinite(province?.lon)
        ? L.latLng(province.lat, province.lon)
        : bounds?.isValid() && bounds.getCenter();
    if (!center) return;
    const token = nextToken();
    const sel = { kind: 'province', token: `f${code}-${token}`, code, latlng: center };
    if (!fly) {
      setSelection(sel);
      return;
    }
    const { PADDING, MAX_ZOOM, MAX_SPAN_DEGREES, ZOOM, DURATION_S } = FOCUS_PROVINCE;
    const compact =
      bounds?.isValid() &&
      bounds.getNorth() - bounds.getSouth() <= MAX_SPAN_DEGREES &&
      bounds.getEast() - bounds.getWest() <= MAX_SPAN_DEGREES;
    if (compact) map.flyToBounds(bounds, { padding: [PADDING, PADDING], maxZoom: MAX_ZOOM, duration: DURATION_S });
    else map.flyTo(center, Math.max(ZOOM, Math.min(map.getZoom(), MAX_ZOOM)), { duration: DURATION_S });
    setSelection(null);
    openAfterMove(token, sel);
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
    focusProvince,
    locate,
    resetView,
  };
}
