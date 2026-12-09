import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import L from 'leaflet';
import { MapContainer, Pane } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { useProvinceBoundaries } from '@/hooks/useProvinceBoundaries';
import { usePreferences } from '@/hooks/usePreferences';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/hooks/useToast';
import { useFavorites } from '@/hooks/useFavorites';
import { DEFAULT_LAYER, LAYER_EXTRAS, LAYER_QUANTITY, getLayer } from '@/constants/mapLayers';
import { NAV_ITEMS, canAccess } from '@/constants/navigation';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { TOAST_LIFE } from '@/constants/toast';
import { getErrorMessage } from '@/utils/apiError';
import { formatDayTime } from '@/utils/format';
import { toDate } from '@/utils/weatherCode';
import PageLoader from '@/components/ui/PageLoader';
import SovereigntyLabels from '@/components/map/SovereigntyLabels';
// Khung bản đồ dùng chung (.vn-map, .map-float, nhãn, tooltip) trước, CSS riêng của trang sau để ghi đè đúng thứ tự.
import '@/components/map/VietnamMap.css';
import './MapPage.css';
import { MAP_PANES } from './constants/mapPanes';
import { FAVORITES_REFRESH_MS, FOCUS_STORM, MAP_SIDE_TABS, MOBILE_MEDIA_QUERY, SIDE_PANEL_MIN_PX } from './constants/mapConfig';
import { ALERTS_DEFAULT, MAP_OVERLAYS, OVERLAY_DEFAULTS, OVERLAY_ITEMS } from './constants/overlays';
import { ADVISORY_FILTER_DEFAULT } from './constants/advisory';
import { useAdvisories } from './hooks/useAdvisories';
import { useSidePanel } from './hooks/useSidePanel';
import { useStoredToggle } from './hooks/useStoredToggle';
import { useMediaQuery } from './hooks/useMediaQuery';
import { useRegionAdvisory } from './hooks/useRegionAdvisory';
import { useMapConfig } from './hooks/useMapConfig';
import { useAllProvinceWeather, useCommuneLayerWeather, useProvinceLayerWeather } from './hooks/useMapWeather';
import { useCommuneBoundaries } from './hooks/useCommuneBoundaries';
import { useCommuneProvinces } from './hooks/useCommuneProvinces';
import { useChoroplethStyles } from './hooks/useChoroplethStyles';
import { useGridWeather } from './hooks/useGridWeather';
import { useMapSelection } from './hooks/useMapSelection';
import { useRainRadar } from './hooks/useRainRadar';
import { useSelectionPopup } from './hooks/useSelectionPopup';
import { useWeatherTimes } from './hooks/useWeatherTimes';
import { useMapTimeline } from './hooks/useMapTimeline';
import { useStorms } from './hooks/useStorms';
import { useMarinePoints } from './hooks/useMarinePoints';
import { useMarineSeries } from './hooks/useMarineSeries';
import { useFloodStations } from './hooks/useFloodStations';
import { useFloodSeries } from './hooks/useFloodSeries';
import { useElementSize } from './hooks/useElementSize';
import BasemapLayer from './components/basemap/BasemapLayer';
import ChoroplethLayer from './components/basemap/ChoroplethLayer';
import HeatmapLayer from './components/basemap/HeatmapLayer';
import WindArrows from './components/basemap/WindArrows';
import LocationMarker from './components/basemap/LocationMarker';
import MapAttributions from './components/basemap/MapAttributions';
import PlaceMarker from './components/basemap/PlaceMarker';
import RadarLayer from './components/basemap/RadarLayer';
import ViewTracker from './components/basemap/ViewTracker';
import MapLayerPanel from './components/layers/MapLayerPanel';
import MapLayerSheet from './components/layers/MapLayerSheet';
import MapLayerStrip from './components/layers/MapLayerStrip';
import MapLegend from './components/layers/MapLegend';
import MapControls from './components/controls/MapControls';
import MapSearch from './components/controls/MapSearch';
import MapStatus from './components/controls/MapStatus';
import MapTimeline from './components/controls/MapTimeline';
import AdvisoryBadges from './components/advisory/AdvisoryBadges';
import AdvisoryList from './components/advisory/AdvisoryList';
import FavoritesList from './components/panel/FavoritesList';
import StormLayer from './components/storm/StormLayer';
import MarineLayer from './components/marine/MarineLayer';
import FloodLayer from './components/flood/FloodLayer';
import LoginHint from './components/panel/LoginHint';
import MapSidePanel from './components/panel/MapSidePanel';
import MapDockSheet from './components/panel/MapDockSheet';
import AlertsHiddenNote from './components/panel/AlertsHiddenNote';
import { VIETNAM_BOUNDS, afterMove, isRainViewer } from './utils/mapView';
import { filterAdvisories, groupByRegion, levelTone, maxLevel, stormLevel } from './utils/advisory';
import { overlayLegends } from './utils/overlayLegend';

const NO_ITEMS = [];

// Popup đang mở thuộc lớp phủ nào (tắt lớp phủ thì đóng popup của nó).
const OVERLAY_OF_KIND = { storm: MAP_OVERLAYS.STORMS, marine: MAP_OVERLAYS.MARINE, flood: MAP_OVERLAYS.FLOODS };

/** Trang chủ: bản đồ thời tiết thời gian thực theo 34 tỉnh/thành và 3.321 xã/phường (Module 1). */
export default function MapPage() {
  const { geojson, provinces, loading, error, reload } = useProvinceBoundaries();
  const { config, layers, loading: configLoading } = useMapConfig();
  const { prefs } = usePreferences();
  const { user } = useAuth();
  const { resolved } = useTheme();
  const toast = useToast();
  const { t } = useTranslation('map');

  const [map, setMap] = useState(null);
  const [view, setView] = useState({ zoom: null, bounds: null });
  const [layerKey, setLayerKey] = useState(DEFAULT_LAYER);
  // Lớp phủ bật / tắt độc lập (bản đồ nhiệt UC1.5 mặc định bật, radar, bão, sóng biển, lũ sông), không lưu lại.
  const [overlays, setOverlays] = useState(OVERLAY_DEFAULTS);
  // Cảnh báo thời tiết (huy hiệu trên bản đồ + thẻ Cảnh báo): công tắc tổng, nhớ theo trình duyệt (mặc định bật).
  const [alertsOn, toggleAlerts, setAlertsOn] = useStoredToggle(STORAGE_KEYS.MAP_ALERTS, ALERTS_DEFAULT);
  const heatmapOn = overlays[MAP_OVERLAYS.HEATMAP];
  const radarOn = overlays[MAP_OVERLAYS.RADAR];
  const [heatmapReady, setHeatmapReady] = useState(false);
  const [basemapFailed, setBasemapFailed] = useState(false);
  const toggleOverlay = useCallback(
    (key) => (key === MAP_OVERLAYS.ALERTS ? toggleAlerts() : setOverlays((o) => ({ ...o, [key]: !o[key] }))),
    [toggleAlerts],
  );

  // ---- Thanh thời gian (số giờ theo backend, hiện 24 giờ): giờ dự báo đang xem (null = hiện tại) cho lớp tỉnh / xã và bản đồ nhiệt ----
  const times = useWeatherTimes();
  const [stepReady, setStepReady] = useState(true);
  const timeline = useMapTimeline(times.steps, stepReady);
  const forecastAt = timeline.time ? times.steps[timeline.index]?.at || null : null;

  // ---- Dữ liệu ----
  const layer = getLayer(layerKey, layers);
  // layer.key: lớp đang chọn bị tắt trong cấu hình (không còn trong layers) thì dùng lớp đầu tiên còn bật
  const provinceLayer = useProvinceLayerWeather(layer.key, timeline.time);
  const allWeather = useAllProvinceWeather();
  const radar = useRainRadar(radarOn, config.radar);
  const provinceByCode = useMemo(() => Object.fromEntries(provinces.map((p) => [p.code, p])), [provinces]);

  const {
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
  } = useMapSelection(map, { geojson, provinceByCode, allWeather });

  const zoom = view.zoom ?? config.view.zoom;
  const communeMinZoom = config.communeMinZoom;
  const styleUrl = config.basemap ? (resolved === 'dark' ? config.basemap.darkStyleUrl : config.basemap.styleUrl) : null;
  const hasBasemap = Boolean(styleUrl) && !basemapFailed;

  const selectedProvince = selection?.kind === 'province' ? selection.code : null;
  const communeProvinces = useCommuneProvinces({ geojson, zoom, communeMinZoom, bounds: view.bounds, selectedProvince });
  const communes = useCommuneBoundaries(communeProvinces);
  const shownCommuneProvinces = useMemo(
    () => communeProvinces.filter((pc) => communes.byProvince[pc]),
    [communeProvinces, communes.byProvince],
  );
  const communeWeather = useCommuneLayerWeather(layer.key, shownCommuneProvinces, timeline.time);

  // ---- Bản đồ nhiệt: mức toàn quốc / vùng (dưới ngưỡng zoom lớp xã), tô theo thang màu của lớp đã tải ----
  const gridWeather = useGridWeather(layer.key, heatmapOn, timeline.time);
  const heatmapLayer = useMemo(() => layers.find((l) => l.key === gridWeather.grid?.layer), [layers, gridWeather.grid]);
  const heatmapVisible = heatmapOn && zoom < communeMinZoom;
  const heatmapShown = heatmapVisible && heatmapReady;

  // Phát thanh thời gian: chỉ sang giờ kế tiếp khi số liệu của giờ đang xem đã về.
  const stepLoading = provinceLayer.loading || (heatmapOn && gridWeather.loading);
  useEffect(() => setStepReady(!stepLoading), [stepLoading]);

  // ---- Giá trị tô màu ----
  const getProvinceValue = useCallback(
    (code) => {
      const v = provinceLayer.byCode[code];
      if (v?.value != null) return v;
      // Giờ dự báo: không lấy thời tiết hiện tại thay thế (sẽ trộn 2 thời điểm).
      if (timeline.time) return undefined;
      const m = allWeather.byCode[code];
      if (m?.[layer.field] == null) return undefined;
      // Chỉ số đi kèm lấy từ cùng bản ghi /weather/all (cùng thời điểm).
      const extra = Object.fromEntries((LAYER_EXTRAS[layer.key] || []).filter((f) => m[f] != null).map((f) => [f, m[f]]));
      return { value: m[layer.field], windDirection: m.windDirection, probability: m.precipitationProbability, extra };
    },
    [provinceLayer.byCode, allWeather.byCode, layer, timeline.time],
  );
  const getCommuneValue = useCallback((code) => communeWeather.byCode[code], [communeWeather.byCode]);
  const { provinceStyle, communeStyle, communeHover, heatmapOpacity } = useChoroplethStyles({
    zoom,
    communeMinZoom,
    shownCommuneProvinces,
    hasBasemap,
    resolved,
    heatmapShown,
  });
  const timeLabel = forecastAt ? formatDayTime(forecastAt) : null;

  // ---- Mũi tên gió (lớp gió / gió giật): tâm tỉnh (nơi chưa hiện lớp xã) + tâm xã ----
  const windPoints = useMemo(() => {
    if (layer.quantity !== LAYER_QUANTITY.WIND) return [];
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
  }, [layer.quantity, provinces, shownCommuneProvinces, getProvinceValue, communeWeather.byCode]);

  // ---- Bão / ATNĐ, sóng biển, lũ sông ----
  const storms = useStorms();
  const marine = useMarinePoints(overlays[MAP_OVERLAYS.MARINE]);
  const floods = useFloodStations(overlays[MAP_OVERLAYS.FLOODS]);
  const marineSeries = useMarineSeries(selection?.kind === 'marine' ? selection.id : null);
  const floodSeries = useFloodSeries(selection?.kind === 'flood' ? selection.id : null);
  const stormsShown = overlays[MAP_OVERLAYS.STORMS] ? storms.storms : NO_ITEMS;

  const selectOverlayItem = useCallback(
    (kind) => (item, latlng) => setSelection({ kind, token: `${kind}-${item.id}-${Date.now()}`, id: item.id, latlng }),
    [setSelection],
  );
  const selectStorm = useMemo(() => selectOverlayItem('storm'), [selectOverlayItem]);
  const selectMarine = useMemo(() => selectOverlayItem('marine'), [selectOverlayItem]);
  const selectFlood = useMemo(() => selectOverlayItem('flood'), [selectOverlayItem]);

  // Tắt lớp phủ thì đóng popup của lớp đó.
  useEffect(() => {
    const overlay = OVERLAY_OF_KIND[selection?.kind];
    if (overlay && !overlays[overlay]) setSelection(null);
  }, [overlays, selection?.kind, setSelection]);

  // Lớp phủ người dùng vừa bật mà không tải được (bão luôn tải, không báo để tránh nhắc mỗi lần mở trang).
  useEffect(() => {
    if (overlays[MAP_OVERLAYS.MARINE] && marine.error && !marine.data) toast.warn(t('marine.loadError'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marine.error]);
  useEffect(() => {
    if (overlays[MAP_OVERLAYS.FLOODS] && floods.error && !floods.data) toast.warn(t('flood.loadError'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [floods.error]);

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
    if (radarOn && radar.error) toast.warn(t('radarError'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [radar.error]);

  // ---- Cảnh báo 48 giờ tới, Địa điểm của tôi (đăng nhập), mục "48 giờ tới" của popup tỉnh ----
  const advisories = useAdvisories();
  const favorites = useFavorites({ refreshMs: FAVORITES_REFRESH_MS });
  // Khung giờ đi làm của người dùng (Tài khoản → Tùy chọn); khách / chưa lưu: backend dùng khung mặc định.
  const regionAdvisory = useRegionAdvisory(selectedProvince, favorites.commuteWindows);
  const mobile = useMediaQuery(MOBILE_MEDIA_QUERY);
  const side = useSidePanel();
  const [sheet, setSheet] = useState(false); // màn hẹp: bảng "Cảnh báo | Địa điểm của tôi" trượt từ dưới lên
  const [layerSheet, setLayerSheet] = useState(false); // màn hẹp: bảng trượt "Mở rộng" của Lớp dữ liệu
  const nameOf = useCallback((code) => provinceByCode[code]?.name || code, [provinceByCode]);

  const toggleFavorite = useCallback(
    async (province) => {
      if (!favorites.enabled) {
        toast.info(<LoginHint text={t('favorites.loginRequired')} />, t('favorites.panelTitle'));
        return;
      }
      try {
        const added = await favorites.toggle(province.code);
        toast.success(t(added ? 'favorites.added' : 'favorites.removed', { name: province.name }));
      } catch (err) {
        toast.error(getErrorMessage(err, t('favorites.saveError')));
      }
    },
    [favorites.enabled, favorites.toggle, toast, t],
  );

  const favorite = useMemo(
    () =>
      selectedProvince && provinceByCode[selectedProvince]
        ? {
            active: favorites.codes.has(selectedProvince),
            busy: favorites.pendingCode === selectedProvince,
            onToggle: () => toggleFavorite(provinceByCode[selectedProvince]),
          }
        : null,
    [selectedProvince, provinceByCode, favorites.codes, favorites.pendingCode, toggleFavorite],
  );

  // Bấm một tỉnh trong bảng Cảnh báo / Địa điểm của tôi: đóng bảng trượt (màn hẹp), bay tới tỉnh rồi mở popup.
  const selectFromDock = (code) => {
    setSheet(false);
    focusProvince(code);
  };

  // Bấm một cơn bão trong thẻ Cảnh báo: bật lớp bão nếu đang tắt, bay tới vị trí hiện tại rồi mở popup bão.
  const focusStorm = (storm) => {
    setSheet(false);
    if (!map) return;
    setOverlays((o) => (o[MAP_OVERLAYS.STORMS] ? o : { ...o, [MAP_OVERLAYS.STORMS]: true }));
    const latlng = L.latLng(storm.position.lat, storm.position.lon);
    setSelection(null);
    map.flyTo(latlng, Math.max(FOCUS_STORM.ZOOM, Math.min(map.getZoom(), communeMinZoom - 1)), { duration: FOCUS_STORM.DURATION_S });
    afterMove(map, () => selectStorm(storm, latlng));
  };

  // Thẻ Cảnh báo + huy hiệu trên bản đồ: lọc theo "Hôm nay | 48 giờ" và "Chỉ nguy hiểm", gom một nhóm mỗi tỉnh; bão / ATNĐ
  // đang hoạt động ở đầu danh sách (có thể ảnh hưởng Việt Nam: DANGER, còn lại WARNING). Số của thẻ = số tỉnh + số cơn bão.
  const [advFilter, setAdvFilter] = useState(ADVISORY_FILTER_DEFAULT);
  const advGroups = useMemo(() => groupByRegion(filterAdvisories(advisories.items, advFilter)), [advisories.items, advFilter]);
  const alertStorms = useMemo(
    () => (advFilter.dangerOnly ? storms.storms.filter((s) => stormLevel(s) === 'DANGER') : storms.storms),
    [storms.storms, advFilter.dangerOnly],
  );
  const alertLevel = maxLevel([...advGroups, ...alertStorms.map((s) => ({ level: stormLevel(s) }))]);
  // Nút "Ẩn" ở thẻ Cảnh báo: tắt cảnh báo như công tắc ở Lớp dữ liệu › Mở rộng, kèm thông báo có "Hoàn tác".
  const hideAlerts = () => {
    setSheet(false);
    setAlertsOn(false);
    toast.info(<AlertsHiddenNote onUndo={() => setAlertsOn(true)} />, null, { life: TOAST_LIFE.UNDO });
  };
  // Tắt cảnh báo: bỏ thẻ Cảnh báo; thẻ Địa điểm của tôi chỉ hiện khi có nội dung (đã đăng nhập và có địa điểm) - không còn
  // thẻ nào thì ẩn cả bảng bên trái / nút mở bảng trên màn hẹp.
  const hasFavorites = favorites.enabled && favorites.regions.length > 0;
  const sideTabs = [
    alertsOn && {
      key: MAP_SIDE_TABS.ADVISORIES,
      icon: 'pi pi-exclamation-triangle',
      label: t('advisory.panelTitle'),
      count: advGroups.length + alertStorms.length,
      level: alertLevel,
      content: (
        <AdvisoryList
          advisories={advisories}
          groups={advGroups}
          storms={alertStorms}
          filter={advFilter}
          onFilterChange={setAdvFilter}
          onHide={hideAlerts}
          prefs={prefs}
          nameOf={nameOf}
          onSelect={selectFromDock}
          onSelectStorm={focusStorm}
        />
      ),
    },
    (alertsOn || hasFavorites) && {
      key: MAP_SIDE_TABS.FAVORITES,
      icon: 'pi pi-star',
      label: t('favorites.panelTitle'),
      count: favorites.regions.length,
      level: null,
      content: (
        <FavoritesList
          favorites={favorites}
          advisoryByRegion={advisories.byRegion}
          showAdvisories={alertsOn}
          prefs={prefs}
          nameOf={nameOf}
          onSelect={selectFromDock}
        />
      ),
    },
  ].filter(Boolean);
  // Nút mở bảng trên màn hẹp: theo thẻ đầu tiên đang có (Cảnh báo, hoặc Địa điểm của tôi khi đã tắt cảnh báo).
  const firstTab = sideTabs[0] || null;
  const sheetTone = firstTab?.level ? levelTone(firstTab.level) : null;

  // ---- Popup: dữ liệu cho popup bão / điểm biển / trạm lũ và giá trị lớp ở giờ dự báo (ghi nhớ để popup không dựng lại) ----
  const stormPopupData = useMemo(() => ({ byId: storms.byId, source: storms.source }), [storms.byId, storms.source]);
  const marinePopupData = useMemo(() => ({ byId: marine.byId, series: marineSeries }), [marine.byId, marineSeries]);
  const floodPopupData = useMemo(
    () => ({ byId: floods.byId, series: floodSeries, generatedAt: floods.generatedAt }),
    [floods.byId, floodSeries, floods.generatedAt],
  );
  const popupForecast = useMemo(
    () => (forecastAt ? { time: forecastAt, valueOf: (code) => provinceLayer.byCode[code]?.value } : null),
    [forecastAt, provinceLayer.byCode],
  );

  const popup = useSelectionPopup({
    map,
    selection,
    setSelection,
    provinceByCode,
    communeValue: selection?.commune ? getCommuneValue(selection.commune.code)?.value : undefined,
    allWeather,
    layer,
    prefs,
    canSimulate: canAccess(NAV_ITEMS.find((i) => i.key === 'simulation'), user),
    regionAdvisory,
    horizonHours: advisories.horizonHours,
    favorite,
    forecast: popupForecast,
    showAlerts: alertsOn,
    storms: stormPopupData,
    marine: marinePopupData,
    floods: floodPopupData,
  });

  // ---- Lớp dữ liệu: 6 lớp chính + phần Mở rộng (lớp nâng cao, công tắc lớp phủ / hiển thị); chú giải gọn của lớp phủ đang
  // bật và có dữ liệu ----
  const overlayItems = OVERLAY_ITEMS.map((o) => ({
    ...o,
    on: o.key === MAP_OVERLAYS.ALERTS ? alertsOn : overlays[o.key],
    idle: o.key === MAP_OVERLAYS.HEATMAP && heatmapOn && !heatmapVisible,
    available: o.key === MAP_OVERLAYS.RADAR ? config.radar?.enabled !== false : true,
    badge: o.key === MAP_OVERLAYS.STORMS ? storms.storms.length : 0,
  }));
  const legends = overlayLegends({
    storms: overlays[MAP_OVERLAYS.STORMS] && storms.storms.length > 0,
    marine: overlays[MAP_OVERLAYS.MARINE] && marine.points.length > 0,
    floods: overlays[MAP_OVERLAYS.FLOODS] && floods.stations.length > 0,
  });
  const selectLayer = (key) => {
    setLayerKey(key);
    setLayerSheet(false); // màn hẹp: chọn lớp nâng cao xong đóng bảng trượt để xem bản đồ
  };
  const layerProps = { value: layer.key, onChange: selectLayer, layers, overlays: overlayItems, onToggle: toggleOverlay };

  // Cột trái (màn rộng) kết thúc phía trên chú giải: chú giải cao lên khi bật thêm lớp phủ.
  const [legendEl, setLegendEl] = useState(null);
  const legendSize = useElementSize(legendEl);
  // Bảng chọn lớp đang mở phần "Mở rộng" và cột trái thấp: bảng 2 thẻ bên dưới không đủ chỗ cho nội dung thì chỉ hiện hàng
  // thẻ; bấm một thẻ / nút mở thì thu gọn phần Mở rộng để nhường chỗ.
  const [leftEl, setLeftEl] = useState(null);
  const [layerPanelEl, setLayerPanelEl] = useState(null);
  const leftHeight = useElementSize(leftEl).height;
  const layerPanelHeight = useElementSize(layerPanelEl).height;
  const sideCramped = side.layersExpanded && leftHeight > 0 && leftHeight - layerPanelHeight - 8 < SIDE_PANEL_MIN_PX;
  const showSide = (tab) => {
    if (tab) side.setTab(tab);
    else if (!side.open) side.toggle();
    side.toggleLayers();
  };

  if (loading || configLoading) return <PageLoader message={t('loading')} />;
  if (error) {
    return (
      <div className="page stack gap-16 align-items-center map-page__error">
        {/* Dịch lúc render theo khóa lỗi (không hiện message thô của trình duyệt / JS). */}
        <Message severity="error" text={t(error.i18nKey || 'errors.boundaryUnavailable', error.i18nParams)} />
        <Button label={t('common:actions.retry')} icon="pi pi-refresh" onClick={reload} />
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
        {hasBasemap && <BasemapLayer styleUrl={styleUrl} onError={() => setBasemapFailed(true)} />}

        <Pane name={MAP_PANES.HEATMAP.name} style={{ zIndex: MAP_PANES.HEATMAP.zIndex }}>
          {heatmapOn && (
            <HeatmapLayer
              grid={gridWeather.grid}
              layer={heatmapLayer}
              geojson={geojson}
              theme={resolved}
              visible={heatmapVisible}
              opacity={heatmapOpacity}
              onReadyChange={setHeatmapReady}
            />
          )}
        </Pane>

        <Pane name={MAP_PANES.PROVINCES.name} style={{ zIndex: MAP_PANES.PROVINCES.zIndex }}>
          <ChoroplethLayer
            data={geojson}
            layer={layer}
            getValue={getProvinceValue}
            styleBase={provinceStyle}
            getTitle={(f) => f.properties.name}
            selectedCode={selectedProvince}
            onSelect={selectProvince}
            hoverStyle={{ weight: 2 }}
            prefs={prefs}
            timeLabel={timeLabel}
          />
        </Pane>

        <Pane name={MAP_PANES.COMMUNES.name} style={{ zIndex: MAP_PANES.COMMUNES.zIndex }}>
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
              prefs={prefs}
              timeLabel={timeLabel}
            />
          ))}
        </Pane>

        {/* Vùng ảnh hưởng (nón) của bão: dưới radar và nhãn bản đồ nền; StormTrack vẽ vào pane này theo tên. */}
        <Pane name={MAP_PANES.STORM_CONE.name} style={{ zIndex: MAP_PANES.STORM_CONE.zIndex }} />

        <Pane name={MAP_PANES.RADAR.name} style={{ zIndex: MAP_PANES.RADAR.zIndex }}>
          {radarOn && <RadarLayer url={radar.tileUrl} radar={config.radar} withAttribution={!radarAttributionInConfig} />}
        </Pane>

        <Pane name={MAP_PANES.MARKS.name} style={{ zIndex: MAP_PANES.MARKS.zIndex }}>
          {myLocation && <LocationMarker {...myLocation} />}
        </Pane>

        <Pane name={MAP_PANES.STORM_TRACK.name} style={{ zIndex: MAP_PANES.STORM_TRACK.zIndex }}>
          <StormLayer storms={stormsShown} maxBounds={config.view.maxBounds} zoom={zoom} prefs={prefs} onSelect={selectStorm} />
        </Pane>

        <Pane name={MAP_PANES.MARINE.name} style={{ zIndex: MAP_PANES.MARINE.zIndex }}>
          {overlays[MAP_OVERLAYS.MARINE] && <MarineLayer points={marine.points} zoom={zoom} theme={resolved} onSelect={selectMarine} />}
        </Pane>

        <Pane name={MAP_PANES.FLOODS.name} style={{ zIndex: MAP_PANES.FLOODS.zIndex }}>
          {overlays[MAP_OVERLAYS.FLOODS] && <FloodLayer stations={floods.stations} zoom={zoom} onSelect={selectFlood} />}
        </Pane>

        <Pane name={MAP_PANES.ARROWS.name} style={{ zIndex: MAP_PANES.ARROWS.zIndex }}>
          <WindArrows points={windPoints} bounds={view.bounds} small={zoom >= communeMinZoom} />
        </Pane>

        <Pane name={MAP_PANES.ADVISORIES.name} style={{ zIndex: MAP_PANES.ADVISORIES.zIndex }}>
          {alertsOn && (
            <AdvisoryBadges
              groups={advGroups}
              provinceByCode={provinceByCode}
              labels={config.sovereigntyLabels}
              zoom={zoom}
              visible={zoom < communeMinZoom}
              onSelect={(code) => focusProvince(code, { fly: false })}
            />
          )}
        </Pane>

        <SovereigntyLabels labels={config.sovereigntyLabels} zoom={zoom} />

        {pin && <PlaceMarker lat={pin.latlng.lat} lon={pin.latlng.lng} onClick={() => setSelection(pin)} />}

        {popup}
      </MapContainer>

      {/* Cột trái (màn rộng), phía tây bản đồ, xa nhãn chủ quyền; kết thúc phía trên chú giải (chiều cao chú giải đo được là
          giá trị động): bảng Lớp dữ liệu (cao cố định) và bên dưới bảng "Cảnh báo | Địa điểm của tôi" chiếm phần còn lại,
          cuộn bên trong. Không còn thẻ nào (tắt cảnh báo, chưa có địa điểm) thì chỉ còn bảng Lớp dữ liệu. */}
      {!mobile && (
        <div
          ref={setLeftEl}
          className={`map-left ${firstTab ? 'map-left--with-side' : ''}`}
          style={legendSize.height ? { bottom: legendSize.height + 40 } : undefined}
        >
          <MapLayerPanel ref={setLayerPanelEl} {...layerProps} expanded={side.layersExpanded} onToggleExpanded={side.toggleLayers} />
          {firstTab && (
            <MapSidePanel
              tabs={sideTabs}
              active={side.tab}
              onChange={sideCramped ? showSide : side.setTab}
              open={side.open && !sideCramped}
              onToggle={sideCramped ? () => showSide() : side.toggle}
            />
          )}
        </div>
      )}

      {/* Góc phải trên (màn rộng): huy hiệu trạng thái dữ liệu. */}
      {!mobile && <MapStatus offline={offline} stale={stale} observedAt={observedAt} loadingCommunes={communes.loading} />}

      {/* Màn hẹp: dải chip lớp chính dưới ô tìm kiếm (chip "Mở rộng" mở bảng trượt lớp nâng cao / lớp phủ / hiển thị); nút góc
          phải trên mở bảng trượt "Cảnh báo | Địa điểm của tôi". */}
      {mobile && (
        <>
          <MapLayerStrip layers={layers} value={layer.key} onChange={selectLayer} sheetOpen={layerSheet} onMore={() => setLayerSheet(true)} />
          {firstTab && (
            <div className="map-float map-mobile-tools">
              <button
                type="button"
                className="map-ctrl map-mobile-tools__btn"
                aria-label={firstTab.count > 0 ? t('dock.openWithCount', { title: firstTab.label, count: firstTab.count }) : firstTab.label}
                aria-haspopup="dialog"
                aria-expanded={sheet}
                title={firstTab.label}
                onClick={() => setSheet(true)}
              >
                <i className={`${firstTab.icon} ${sheetTone ? `adv-text--${sheetTone}` : ''}`} aria-hidden="true" />
                {firstTab.count > 0 && (
                  <span className={`map-mobile-tools__count ${sheetTone ? `adv-bg--${sheetTone}` : ''}`}>{firstTab.count}</span>
                )}
              </button>
            </div>
          )}
          <MapDockSheet
            visible={sheet}
            onHide={() => setSheet(false)}
            tabs={sideTabs}
            active={side.tab}
            onChange={side.setTab}
          />
          <MapLayerSheet visible={layerSheet} onHide={() => setLayerSheet(false)} extrasProps={layerProps} />
        </>
      )}

      <div className={`map-float map-search ${mobile && firstTab ? 'map-search--docked' : ''}`}>
        <i className="pi pi-search map-search__icon" />
        <MapSearch
          getBias={() => {
            const c = map?.getCenter();
            return c && map.getZoom() >= 8 ? { lat: c.lat, lon: c.lng } : null;
          }}
          onPick={pickSearchResult}
          onError={() => toast.warn(t('searchError'))}
        />
      </div>

      {times.steps.length > 1 && (
        <MapTimeline
          steps={times.steps}
          index={timeline.index}
          onChange={timeline.setIndex}
          playing={timeline.playing}
          onTogglePlay={timeline.togglePlay}
          onReset={timeline.reset}
          loading={stepLoading && timeline.index > 0}
        />
      )}

      <MapLegend ref={setLegendEl} layer={layer} prefs={prefs} radarTime={radarOn ? radar.time : undefined} overlays={legends} />
      <MapControls map={map} onLocate={locate} locating={locating} onReset={resetView} />
    </div>
  );
}
