import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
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
import { DEFAULT_LAYER, getLayer } from '@/constants/mapLayers';
import { NAV_ITEMS, canAccess } from '@/constants/navigation';
import { getErrorMessage } from '@/utils/apiError';
import { toDate } from '@/utils/weatherCode';
import PageLoader from '@/components/ui/PageLoader';
import SovereigntyLabels from '@/components/map/SovereigntyLabels';
// Khung bản đồ dùng chung (.vn-map, .map-float, nhãn, tooltip) trước, CSS riêng của trang sau để ghi đè đúng thứ tự.
import '@/components/map/VietnamMap.css';
import './MapPage.css';
import { MAP_PANES } from './constants/mapPanes';
import { FAVORITES_REFRESH_MS, MAP_DOCK_PANELS, MOBILE_MEDIA_QUERY } from './constants/mapConfig';
import { useAdvisories } from './hooks/useAdvisories';
import { useDockPanels } from './hooks/useDockPanels';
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
import BasemapLayer from './components/BasemapLayer';
import ChoroplethLayer from './components/ChoroplethLayer';
import HeatmapLayer from './components/HeatmapLayer';
import WindArrows from './components/WindArrows';
import LocationMarker from './components/LocationMarker';
import MapAttributions from './components/MapAttributions';
import PlaceMarker from './components/PlaceMarker';
import RadarLayer from './components/RadarLayer';
import ViewTracker from './components/ViewTracker';
import MapLayerPanel from './components/MapLayerPanel';
import MapLegend from './components/MapLegend';
import MapControls from './components/MapControls';
import MapSearch from './components/MapSearch';
import MapStatus from './components/MapStatus';
import AdvisoryBadges from './components/AdvisoryBadges';
import AdvisoryList from './components/AdvisoryList';
import FavoritesList from './components/FavoritesList';
import LoginHint from './components/LoginHint';
import MapDockPanel from './components/MapDockPanel';
import MapDockSheet from './components/MapDockSheet';
import { VIETNAM_BOUNDS, isRainViewer } from './utils/mapView';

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
  const [radarOn, setRadarOn] = useState(false);
  // UC1.5: bản đồ nhiệt hiện mặc định cho lớp đang chọn (người dùng tắt được, không lưu lại)
  const [heatmapOn, setHeatmapOn] = useState(true);
  const [heatmapReady, setHeatmapReady] = useState(false);
  const [basemapFailed, setBasemapFailed] = useState(false);

  // ---- Dữ liệu ----
  const layer = getLayer(layerKey, layers);
  // layer.key: lớp đang chọn bị tắt trong cấu hình (không còn trong layers) thì dùng lớp đầu tiên còn bật
  const provinceLayer = useProvinceLayerWeather(layer.key);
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
  const communeWeather = useCommuneLayerWeather(layer.key, shownCommuneProvinces);

  // ---- Bản đồ nhiệt: mức toàn quốc / vùng (dưới ngưỡng zoom lớp xã), tô theo thang màu của lớp đã tải ----
  const gridWeather = useGridWeather(layer.key, heatmapOn);
  const heatmapLayer = useMemo(() => layers.find((l) => l.key === gridWeather.grid?.layer), [layers, gridWeather.grid]);
  const heatmapVisible = heatmapOn && zoom < communeMinZoom;
  const heatmapShown = heatmapVisible && heatmapReady;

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
  const { provinceStyle, communeStyle, communeHover, heatmapOpacity } = useChoroplethStyles({
    zoom,
    communeMinZoom,
    shownCommuneProvinces,
    hasBasemap,
    resolved,
    heatmapShown,
  });

  // ---- Mũi tên gió: tâm tỉnh (nơi chưa hiện lớp xã) + tâm xã ----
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
    if (radarOn && radar.error) toast.warn(t('radarError'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [radar.error]);

  // ---- Cảnh báo 48 giờ tới, Địa điểm của tôi (đăng nhập), mục "48 giờ tới" của popup tỉnh ----
  const advisories = useAdvisories();
  const favorites = useFavorites({ refreshMs: FAVORITES_REFRESH_MS });
  // Khung giờ đi làm của người dùng (Tài khoản → Tùy chọn); khách / chưa lưu: backend dùng khung mặc định.
  const regionAdvisory = useRegionAdvisory(selectedProvince, favorites.commuteWindows);
  const mobile = useMediaQuery(MOBILE_MEDIA_QUERY);
  const dock = useDockPanels();
  const [sheet, setSheet] = useState(null); // màn hẹp: bảng đang mở dạng trượt từ dưới lên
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
    setSheet(null);
    focusProvince(code);
  };

  const dockPanels = [
    {
      key: MAP_DOCK_PANELS.ADVISORIES,
      icon: 'pi pi-exclamation-triangle',
      title: t('advisory.panelTitle'),
      count: advisories.count,
      level: advisories.level,
      content: <AdvisoryList advisories={advisories} prefs={prefs} nameOf={nameOf} onSelect={selectFromDock} />,
    },
    {
      key: MAP_DOCK_PANELS.FAVORITES,
      icon: 'pi pi-star',
      title: t('favorites.panelTitle'),
      count: favorites.regions.length,
      level: null,
      content: (
        <FavoritesList
          favorites={favorites}
          advisoryByRegion={advisories.byRegion}
          prefs={prefs}
          nameOf={nameOf}
          onSelect={selectFromDock}
        />
      ),
    },
  ];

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
  });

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
            />
          ))}
        </Pane>

        <Pane name={MAP_PANES.RADAR.name} style={{ zIndex: MAP_PANES.RADAR.zIndex }}>
          {radarOn && <RadarLayer url={radar.tileUrl} radar={config.radar} withAttribution={!radarAttributionInConfig} />}
        </Pane>

        <Pane name={MAP_PANES.MARKS.name} style={{ zIndex: MAP_PANES.MARKS.zIndex }}>
          {myLocation && <LocationMarker {...myLocation} />}
        </Pane>

        <Pane name={MAP_PANES.ARROWS.name} style={{ zIndex: MAP_PANES.ARROWS.zIndex }}>
          <WindArrows points={windPoints} bounds={view.bounds} small={zoom >= communeMinZoom} />
        </Pane>

        <Pane name={MAP_PANES.ADVISORIES.name} style={{ zIndex: MAP_PANES.ADVISORIES.zIndex }}>
          <AdvisoryBadges
            groups={advisories.groups}
            provinceByCode={provinceByCode}
            labels={config.sovereigntyLabels}
            zoom={zoom}
            visible={zoom < communeMinZoom}
            onSelect={(code) => focusProvince(code, { fly: false })}
          />
        </Pane>

        <SovereigntyLabels labels={config.sovereigntyLabels} zoom={zoom} />

        {pin && <PlaceMarker lat={pin.latlng.lat} lon={pin.latlng.lng} onClick={() => setSelection(pin)} />}

        {popup}
      </MapContainer>

      {/* Cột trái (màn rộng): bảng chọn lớp, dưới là bảng Cảnh báo và Địa điểm của tôi - phía tây bản đồ, xa nhãn chủ quyền. */}
      <div className="map-left">
        <MapLayerPanel
          value={layer.key}
          onChange={setLayerKey}
          layers={layers}
          heatmapOn={heatmapOn}
          heatmapIdle={heatmapOn && !heatmapVisible}
          onToggleHeatmap={() => setHeatmapOn((v) => !v)}
          radarOn={radarOn}
          onToggleRadar={() => setRadarOn((v) => !v)}
          radarAvailable={config.radar?.enabled !== false}
        />
        {!mobile &&
          dockPanels.map((p) => (
            <MapDockPanel
              key={p.key}
              id={p.key}
              icon={p.icon}
              title={p.title}
              count={p.count}
              level={p.level}
              open={Boolean(dock.open[p.key])}
              onToggle={() => dock.toggle(p.key)}
            >
              {p.content}
            </MapDockPanel>
          ))}
      </div>
      {mobile && <MapDockSheet panels={dockPanels} active={sheet} onOpen={setSheet} onClose={() => setSheet(null)} />}

      <div className={`map-float map-search ${mobile ? 'map-search--docked' : ''}`}>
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

      <MapStatus offline={offline} stale={stale} observedAt={observedAt} loadingCommunes={communes.loading} />
      <MapLegend layer={layer} prefs={prefs} radarTime={radarOn ? radar.time : undefined} />
      <MapControls map={map} onLocate={locate} locating={locating} onReset={resetView} />
    </div>
  );
}
