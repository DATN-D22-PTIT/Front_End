import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import { MapContainer, Pane, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { geoApi } from '@/api/geoApi';
import { useProvinceBoundaries } from '@/hooks/useProvinceBoundaries';
import { useMapConfig } from '@/hooks/useMapConfig';
import { useAllProvinceWeather, useCommuneLayerWeather, useProvinceLayerWeather } from '@/hooks/useMapWeather';
import { useCommuneBoundaries } from '@/hooks/useCommuneBoundaries';
import { useRainRadar } from '@/hooks/useRainRadar';
import { usePreferences } from '@/hooks/usePreferences';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/hooks/useToast';
import { DEFAULT_LAYER, getLayer } from '@/constants/mapLayers';
import { ROUTES } from '@/constants/routes';
import { NAV_ITEMS, canAccess } from '@/constants/navigation';
import { findFeatureAt } from '@/utils/geo';
import { formatTime } from '@/utils/format';
import BasemapLayer from '@/components/map/BasemapLayer';
import ChoroplethLayer, { cssVar } from '@/components/map/ChoroplethLayer';
import WindArrows from '@/components/map/WindArrows';
import SovereigntyLabels from '@/components/map/SovereigntyLabels';
import { LocationMarker, MapAttributions, PlaceMarker, RadarLayer, ViewTracker } from '@/components/map/MapOverlays';
import MapLayerPanel from '@/components/map/MapLayerPanel';
import MapLegend from '@/components/map/MapLegend';
import MapControls from '@/components/map/MapControls';
import MapSearch from '@/components/map/MapSearch';
import ProvincePopup from '@/components/map/ProvincePopup';
import PlacePopup from '@/components/map/PlacePopup';
import { toDate } from '@/components/map/weatherCode';
import PageLoader from '@/components/common/PageLoader';

// Khung nhìn bao cả đất liền, Quần đảo Hoàng Sa và Quần đảo Trường Sa.
const VIETNAM_BOUNDS = [
  [6.5, 102.0],
  [23.5, 117.8],
];
const MAX_COMMUNE_PROVINCES = 6;

/** bbox [minLon, minLat, maxLon, maxLat] -> L.LatLngBounds */
const bboxBounds = (b) =>
  Array.isArray(b) && b.length === 4 && b.every(Number.isFinite)
    ? L.latLngBounds([
        [b[1], b[0]],
        [b[3], b[2]],
      ])
    : null;

const isRainViewer = (a) => /rainviewer/i.test(`${a.name} ${a.html}`);

/**
 * Vị trí popup so với điểm neo: đặt phía trên nếu đủ chỗ dưới thanh tìm kiếm, không thì lật xuống dưới;
 * maxHeight giới hạn theo khoảng trống để tiêu đề không bao giờ bị thanh tìm kiếm / mép bản đồ che.
 */
function popupPlacement(map, latlng) {
  const fallback = { flip: false, maxHeight: undefined, padTop: [16, 136] };
  if (!map || !latlng) return fallback;
  try {
    const size = map.getSize();
    const pt = map.latLngToContainerPoint(latlng);
    const mapRect = map.getContainer().getBoundingClientRect();
    const search = document.querySelector('.map-search')?.getBoundingClientRect();
    const top = search ? Math.max(16, Math.round(search.bottom - mapRect.top) + 14) : 16;
    const bottom = 36; // dải chú thích nguồn
    const above = pt.y - top - 24;
    const below = size.y - pt.y - bottom - 24;
    // Zoom nhỏ: maxBounds giữ gần như cả khung nên không kéo bản đồ được -> lật / giới hạn chiều cao.
    // Zoom lớn: để autoPan kéo bản đồ (padding dưới thanh tìm kiếm), không cần giới hạn.
    if (map.getZoom() >= 7) return { flip: false, maxHeight: undefined, padTop: [16, top] };
    const flip = above < 300 && below > above;
    return { flip, maxHeight: Math.max(160, Math.floor(flip ? below : above)), padTop: [16, top] };
  } catch {
    return fallback;
  }
}

/** Đặt popup (đã mở) ngay dưới điểm neo: offset = chiều cao khung nội dung + khoảng cách mũi nhọn. */
function flipBelow(popupLayer, gap, tries = 20) {
  requestAnimationFrame(() => {
    const el = popupLayer.getElement?.();
    const wrapper = el?.querySelector('.leaflet-popup-content-wrapper');
    const h = wrapper?.offsetHeight || 0;
    if (!popupLayer.isOpen?.() || h < 40) {
      if (tries > 0) flipBelow(popupLayer, gap, tries - 1);
      return;
    }
    popupLayer.options.offset = L.point(0, h + gap);
    popupLayer.options.autoPan = true;
    popupLayer.update();
  });
}

/** Chạy fn khi bản đồ bay xong (moveend), có hạn chót để không bị treo nếu không có chuyển động. */
function afterMove(map, fn, timeout = 1600) {
  let done = false;
  const run = () => {
    if (done) return;
    done = true;
    map?.off('moveend', run);
    fn();
  };
  map?.once('moveend', run);
  setTimeout(run, timeout);
}

const geoErrorMessage = (err) => {
  if (err.code === 1) return 'Bạn đã từ chối quyền truy cập vị trí. Bấm biểu tượng ổ khóa cạnh thanh địa chỉ, chọn "Vị trí" → "Cho phép" rồi thử lại.';
  if (err.code === 3) return 'Hết thời gian chờ định vị. Hãy thử lại (bật GPS hoặc đứng nơi thoáng hơn).';
  return 'Không xác định được vị trí của thiết bị. Hãy kiểm tra dịch vụ định vị của hệ điều hành.';
};

/** Trang chủ: bản đồ thời tiết thời gian thực theo 34 tỉnh/thành và 3.321 xã/phường (Module 1). */
export default function MapPage() {
  const { geojson, provinces, loading, error, reload } = useProvinceBoundaries();
  const { config, layers, loading: configLoading } = useMapConfig();
  const { prefs } = usePreferences();
  const { user } = useAuth();
  const { resolved } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();

  const [map, setMap] = useState(null);
  const [view, setView] = useState({ zoom: null, bounds: null });
  const [layerKey, setLayerKey] = useState(DEFAULT_LAYER);
  const [radarOn, setRadarOn] = useState(false);
  const [selection, setSelection] = useState(null);
  const [pin, setPin] = useState(null); // ghim kết quả tìm kiếm gần nhất
  const [myLocation, setMyLocation] = useState(null);
  const [locating, setLocating] = useState(false);
  const [basemapFailed, setBasemapFailed] = useState(false);
  const requestId = useRef(0);

  const layer = getLayer(layerKey, layers);
  const provinceLayer = useProvinceLayerWeather(layerKey);
  const allWeather = useAllProvinceWeather();
  const radar = useRainRadar(radarOn, config.radar);

  const zoom = view.zoom ?? config.view.zoom;
  const communeMinZoom = config.communeMinZoom;
  const styleUrl = config.basemap ? (resolved === 'dark' ? config.basemap.darkStyleUrl : config.basemap.styleUrl) : null;
  const hasBasemap = Boolean(styleUrl) && !basemapFailed;

  const provinceByCode = useMemo(() => Object.fromEntries(provinces.map((p) => [p.code, p])), [provinces]);
  const provinceBoxes = useMemo(
    () =>
      (geojson?.features || []).map((f) => ({
        code: f.properties.code,
        bounds: bboxBounds(f.properties.bbox) || L.geoJSON(f).getBounds(),
      })),
    [geojson],
  );

  // Tỉnh cần hiển thị lớp xã: các tỉnh trong khung nhìn khi zoom >= communeMinZoom, cộng tỉnh đang chọn (zoom >= 7).
  const selectedProvince = selection?.kind === 'province' ? selection.code : null;
  const communeCodesKey = useMemo(() => {
    const codes = [];
    if (zoom >= communeMinZoom && view.bounds) {
      const center = view.bounds.getCenter();
      provinceBoxes
        .filter((b) => b.bounds.intersects(view.bounds))
        .sort((a, b) => a.bounds.getCenter().distanceTo(center) - b.bounds.getCenter().distanceTo(center))
        .slice(0, MAX_COMMUNE_PROVINCES)
        .forEach((b) => codes.push(b.code));
    }
    if (selectedProvince && zoom >= 7 && !codes.includes(selectedProvince)) codes.push(selectedProvince);
    return codes.sort().join(',');
  }, [zoom, communeMinZoom, view.bounds, provinceBoxes, selectedProvince]);
  const communeProvinces = useMemo(() => (communeCodesKey ? communeCodesKey.split(',') : []), [communeCodesKey]);

  const communes = useCommuneBoundaries(communeProvinces);
  const shownCommuneProvinces = useMemo(
    () => communeProvinces.filter((pc) => communes.byProvince[pc]),
    [communeProvinces, communes.byProvince],
  );
  const communeWeather = useCommuneLayerWeather(layerKey, shownCommuneProvinces);

  // ---- Giá trị tô màu ----
  const getProvinceValue = useCallback(
    (code) => {
      const v = provinceLayer.byCode[code];
      if (v?.value != null) return v;
      const m = allWeather.byCode[code];
      if (m?.[layer.field] == null) return undefined;
      return { value: m[layer.field], windDirection: m.windDirection, probability: m.precipitationProbability };
    },
    [provinceLayer.byCode, allWeather.byCode, layer],
  );
  const getCommuneValue = useCallback((code) => communeWeather.byCode[code], [communeWeather.byCode]);

  const shownKey = shownCommuneProvinces.join(',');
  const provinceStyle = useCallback(
    (feature, { selected, hasValue }) => {
      const covered = shownCommuneProvinces.includes(feature.properties.code);
      let fillOpacity;
      if (!hasBasemap) fillOpacity = zoom < 8 ? 0.82 : 0.6;
      else if (zoom < 6) fillOpacity = 0.6;
      else if (zoom < 8) fillOpacity = 0.5;
      else if (zoom < communeMinZoom) fillOpacity = 0.42;
      else fillOpacity = 0.3;
      if (covered) fillOpacity = 0.03;
      if (!hasValue) fillOpacity = Math.min(fillOpacity, 0.2);
      const strong = zoom >= 7 || covered;
      return {
        fillOpacity,
        weight: selected ? 2.6 : strong ? 1.4 : 0.8,
        opacity: 1,
        color: selected ? cssVar('--text') : strong ? cssVar('--map-province-line') : cssVar('--map-stroke'),
      };
    },
    // resolved: đọc lại biến CSS khi đổi sáng/tối
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [zoom, communeMinZoom, shownKey, hasBasemap, resolved],
  );
  // Zoom lớn: một xã phủ gần hết màn hình và giá trị lưới gần như đồng nhất, nên màu nhạt dần để lộ đường phố.
  const communeFill = zoom >= 13 ? 0.07 : zoom >= 12 ? 0.12 : zoom >= 11 ? 0.2 : zoom >= 10 ? 0.34 : 0.44;
  const communeStyle = useCallback(
    (_feature, { selected, hasValue }) => ({
      fillOpacity: hasValue ? communeFill : 0.02,
      weight: selected ? 2.2 : zoom >= 12 ? 0.8 : 0.5,
      opacity: 1,
      color: selected ? cssVar('--text') : cssVar('--map-commune-line'),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [zoom, communeFill, resolved],
  );
  // Hover: zoom lớn chỉ làm đậm viền, không tô kín (tránh che bản đồ nền).
  const communeHover = useMemo(
    () => (zoom >= 11 ? { weight: 2.4 } : { weight: 1.6, fillOpacity: Math.min(0.6, communeFill + 0.14) }),
    [zoom, communeFill],
  );

  // ---- Mũi tên gió ----
  const windPoints = useMemo(() => {
    if (layer.key !== 'wind') return [];
    const pts = provinces
      .filter((p) => !shownCommuneProvinces.includes(p.code))
      .map((p) => {
        const v = getProvinceValue(p.code);
        return { code: p.code, lat: v?.lat ?? p.lat, lon: v?.lon ?? p.lon, windDirection: v?.windDirection, speed: v?.value };
      });
    Object.values(communeWeather.byCode).forEach((v) =>
      pts.push({ code: `c${v.code}`, lat: v.lat, lon: v.lon, windDirection: v.windDirection, speed: v.value }),
    );
    return pts;
  }, [layer.key, provinces, shownCommuneProvinces, getProvinceValue, communeWeather.byCode]);

  // ---- Trạng thái dữ liệu ----
  const observedAt = toDate(provinceLayer.data?.observedAt || allWeather.data?.observedAt);
  const stale = Boolean(provinceLayer.data?.stale ?? allWeather.data?.stale);
  const offline = !provinceLayer.data && !allWeather.data && (provinceLayer.error || allWeather.error);

  // ---- Chú thích nguồn ----
  // RainViewer chỉ ghi nguồn khi bật radar; lớp radar không tự thêm lần nữa nếu cấu hình đã có.
  const radarAttributionInConfig = config.attributions.some(isRainViewer);
  const attributions = useMemo(
    () =>
      config.attributions.filter(
        (a) => (hasBasemap || !/openfreemap|openmaptiles/i.test(`${a.name} ${a.html}`)) && (radarOn || !isRainViewer(a)),
      ),
    [config.attributions, hasBasemap, radarOn],
  );

  // Màn hẹp: mức zoom mặc định cắt mất Hoàng Sa/Trường Sa, nên khớp khung toàn lãnh thổ khi mở trang.
  useEffect(() => {
    if (map && map.getSize().x < 768) map.fitBounds(VIETNAM_BOUNDS, { animate: false });
  }, [map]);

  useEffect(() => {
    if (radarOn && radar.error) toast.warn('Không tải được dữ liệu radar mưa từ RainViewer');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [radar.error]);

  // ---- Hành động ----
  const updateSelection = (token, patch) => setSelection((s) => (s && s.token === token ? { ...s, ...patch } : s));
  const nextToken = () => {
    requestId.current += 1;
    return requestId.current;
  };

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

  /** Dữ liệu gần đúng khi service1 không phản hồi: tìm tỉnh trên ranh giới đã tải. */
  const localInfo = (lat, lon) => {
    const f = findFeatureAt(geojson, lat, lon);
    const p = f && provinceByCode[f.properties.code];
    if (!p) return { lat, lon, insideVietnam: undefined, province: null, commune: null, displayName: null, weather: null };
    const m = allWeather.byCode[p.code];
    return {
      lat,
      lon,
      insideVietnam: true,
      province: { code: p.code, name: p.name },
      commune: null,
      displayName: p.name,
      weather: m ? { ...m, observedAt: allWeather.data?.observedAt, stale: allWeather.data?.stale } : null,
    };
  };

  /**
   * Mục tìm kiếm đã có mã tỉnh/xã (kết quả nội bộ, hoặc kết quả ngoài đã được backend xác định theo ranh giới):
   * không bao giờ báo "ngoài lãnh thổ" (vd. Vịnh Hạ Long nằm trên biển, ngoài ranh giới xã đã đơn giản hóa).
   */
  const withItemCodes = (info, item) => {
    const p = item.provinceCode && provinceByCode[item.provinceCode];
    if (!p || (info?.insideVietnam !== false && info?.province)) return info;
    const m = allWeather.byCode[p.code];
    return {
      ...(info || {}),
      lat: Number(item.lat),
      lon: Number(item.lon),
      insideVietnam: true,
      province: { code: p.code, name: p.name },
      weather: info?.weather || (m ? { ...m, observedAt: allWeather.data?.observedAt, stale: allWeather.data?.stale } : null),
    };
  };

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
    // Mở popup sau khi bay xong để autoPan tính đúng khoảng trống dưới thanh tìm kiếm.
    afterMove(map, () => {
      if (requestId.current === token) setSelection((s) => s || sel);
    });
    const done = (info) => {
      updateSelection(token, { info, loading: false });
      setPin((p) => (p?.token === token ? { ...p, info, loading: false } : p));
      sel.info = info;
      sel.loading = false;
    };
    geoApi
      .reverse(lat, lon)
      .then((info) => done(withItemCodes(info, item)))
      .catch(() => done(withItemCodes(localInfo(lat, lon), item)));
  };

  const onPosition = ({ coords }) => {
    const { latitude: lat, longitude: lon, accuracy } = coords;
    setLocating(false);
    setMyLocation({ lat, lon, accuracy });
    map?.flyTo([lat, lon], 13, { duration: 0.9 });
    const token = nextToken();
    const sel = { kind: 'location', token, latlng: { lat, lng: lon }, accuracy, info: null, loading: true };
    setSelection(null);
    afterMove(map, () => {
      if (requestId.current === token) setSelection((s) => s || sel);
    });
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
        done(localInfo(lat, lon));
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

  const canSimulate = canAccess(NAV_ITEMS.find((i) => i.key === 'simulation'), user);
  const selectedCommuneValue = selection?.commune ? getCommuneValue(selection.commune.code)?.value : undefined;

  // Popup được ghi nhớ: react-leaflet gọi popup.update() (kèm autoPan) mỗi khi children đổi,
  // nếu tạo mới mỗi lần render (vd. do moveend) sẽ thành vòng lặp pan -> render -> pan.
  const popup = useMemo(() => {
    if (!selection) return null;
    const goForecast = (code) => navigate(`${ROUTES.FORECAST}?region=${code}`);
    const close = () => setSelection(null);
    const place = popupPlacement(map, selection.latlng);
    const anchorY = selection.kind === 'place' ? -30 : 7;
    const props = {
      position: selection.latlng,
      closeButton: false,
      // Mọi popup đều autoPan, chừa khoảng dưới thanh tìm kiếm nổi (tìm kiếm/định vị: popup mở sau khi bay xong).
      // Popup lật xuống: bật autoPan sau khi đã đặt đúng offset (tránh kéo bản đồ theo vị trí phía trên).
      autoPan: !place.flip,
      autoPanPaddingTopLeft: place.padTop,
      autoPanPaddingBottomRight: [16, 40],
      maxWidth: 320,
      minWidth: 290,
      maxHeight: place.maxHeight,
      offset: [0, anchorY],
      className: `prov-popup-wrap${place.flip ? ' is-below' : ''}`,
      // Lật xuống dưới điểm neo: cần chiều cao thật của popup (sau khi nội dung render) để đặt offset.
      ref: place.flip
        ? (popupLayer) => {
            if (!popupLayer || popupLayer._wfFlipped) return;
            popupLayer._wfFlipped = true;
            flipBelow(popupLayer, selection.kind === 'place' ? 6 : 14);
          }
        : undefined,
      eventHandlers: {
        // Leaflet tự đóng popup khi bấm ra ngoài; chỉ bỏ chọn nếu popup bị đóng đúng là popup đang chọn.
        remove: () => setSelection((s) => (s === selection ? null : s)),
      },
    };
    if (selection.kind === 'province') {
      const province = provinceByCode[selection.code];
      if (!province) return null;
      return (
        <Popup key={selection.token} {...props}>
          <ProvincePopup
            province={province}
            commune={selection.commune ? { ...selection.commune, value: selectedCommuneValue } : null}
            metrics={allWeather.byCode[province.code]}
            observedAt={allWeather.data?.observedAt}
            stale={allWeather.data?.stale}
            layer={layer}
            prefs={prefs}
            onClose={close}
            onForecast={() => goForecast(province.code)}
            onSimulate={canSimulate ? () => navigate(`${ROUTES.SIMULATION}?region=${province.code}`) : undefined}
          />
        </Popup>
      );
    }
    return (
      <Popup key={selection.token} {...props}>
        <PlacePopup
          title={selection.kind === 'place' ? selection.title : null}
          subtitle={selection.kind === 'place' ? selection.subtitle : null}
          info={selection.info}
          loading={selection.loading}
          accuracy={selection.kind === 'location' ? selection.accuracy : null}
          prefs={prefs}
          onForecast={goForecast}
          onClose={close}
        />
      </Popup>
    );
    // map: chỉ đổi một lần khi bản đồ tạo xong; vị trí popup tính tại thời điểm mở.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selection, provinceByCode, selectedCommuneValue, allWeather.byCode, allWeather.data, layer, prefs, canSimulate, navigate]);

  if (loading || configLoading) return <PageLoader message="Đang tải bản đồ..." />;
  if (error) {
    return (
      <div className="page stack gap-16" style={{ alignItems: 'center', paddingTop: 80 }}>
        <Message severity="error" text={error.message} />
        <Button label="Thử lại" icon="pi pi-refresh" onClick={reload} />
      </div>
    );
  }

  return (
    <div className="map-page">
      <MapContainer
        ref={setMap}
        center={config.view.center}
        zoom={config.view.zoom}
        minZoom={config.view.minZoom}
        maxZoom={config.view.maxZoom}
        maxBounds={config.view.maxBounds}
        maxBoundsViscosity={0.8}
        zoomSnap={0.25}
        zoomControl={false}
        attributionControl
        className={`vn-map vn-map--weather ${hasBasemap ? 'vn-map--basemap' : ''}`}
      >
        <ViewTracker onChange={setView} />
        <MapAttributions items={attributions} />
        {styleUrl && !basemapFailed && <BasemapLayer styleUrl={styleUrl} onError={() => setBasemapFailed(true)} />}

        <Pane name="wf-provinces" style={{ zIndex: 402 }}>
          <ChoroplethLayer
            data={geojson}
            layer={layer}
            getValue={getProvinceValue}
            styleBase={provinceStyle}
            getTitle={(f) => f.properties.name}
            selectedCode={selectedProvince}
            onSelect={selectProvince}
            hoverStyle={{ weight: 2 }}
          />
        </Pane>

        <Pane name="wf-communes" style={{ zIndex: 404 }}>
          {shownCommuneProvinces.map((pc) => (
            <ChoroplethLayer
              key={pc}
              data={communes.byProvince[pc]}
              layer={layer}
              getValue={getCommuneValue}
              styleBase={communeStyle}
              getTitle={(f) => `${f.properties.fullName || f.properties.name} · ${provinceByCode[pc]?.name || ''}`}
              selectedCode={selection?.commune?.code}
              onSelect={selectCommune}
              hoverStyle={communeHover}
            />
          ))}
        </Pane>

        <Pane name="wf-radar" style={{ zIndex: 406 }}>
          {radarOn && <RadarLayer url={radar.tileUrl} radar={config.radar} withAttribution={!radarAttributionInConfig} />}
        </Pane>

        <Pane name="wf-marks" style={{ zIndex: 408 }}>
          {myLocation && <LocationMarker {...myLocation} />}
        </Pane>

        <Pane name="wf-arrows" style={{ zIndex: 450 }}>
          <WindArrows points={windPoints} bounds={view.bounds} small={zoom >= communeMinZoom} />
        </Pane>

        <SovereigntyLabels labels={config.sovereigntyLabels} zoom={zoom} />

        {pin && <PlaceMarker lat={pin.latlng.lat} lon={pin.latlng.lng} onClick={() => setSelection(pin)} />}

        {popup}
      </MapContainer>

      <MapLayerPanel
        value={layerKey}
        onChange={setLayerKey}
        layers={layers}
        radarOn={radarOn}
        onToggleRadar={() => setRadarOn((v) => !v)}
        radarAvailable={config.radar?.enabled !== false}
      />

      <div className="map-float map-search">
        <i className="pi pi-search map-search__icon" />
        <MapSearch
          getBias={() => {
            const c = map?.getCenter();
            return c && map.getZoom() >= 8 ? { lat: c.lat, lon: c.lng } : null;
          }}
          onPick={pickSearchResult}
          onError={() => toast.warn('Không tìm kiếm được lúc này, vui lòng thử lại sau')}
        />
      </div>

      <div className={`map-float map-status ${offline ? 'is-offline' : stale ? 'is-stale' : ''}`}>
        <span className={`live-dot live-dot--static ${offline || stale ? 'live-dot--warn' : ''}`} />
        {offline ? 'Ngoại tuyến' : stale ? 'Dữ liệu cũ' : 'Trực tuyến'}
        {observedAt && <span className="faint">· {formatTime(observedAt)}</span>}
        {communes.loading && <i className="pi pi-spin pi-spinner faint" aria-label="Đang tải ranh giới xã" />}
      </div>

      <MapLegend layer={layer} radarTime={radarOn ? radar.time : undefined} />
      <MapControls map={map} onLocate={locate} locating={locating} onReset={resetView} />
    </div>
  );
}
