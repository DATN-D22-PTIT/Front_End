import { useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Popup } from 'react-leaflet';
import { ROUTES, withRegion } from '@/constants/routes';
import ProvincePopup from '../components/place/ProvincePopup';
import PlacePopup from '../components/place/PlacePopup';
import StormPopup from '../components/storm/StormPopup';
import MarinePopup from '../components/marine/MarinePopup';
import FloodPopup from '../components/flood/FloodPopup';
import { flipBelow, popupPlacement } from '../utils/popupPlacement';

// Popup có biểu đồ (điểm biển, trạm lũ) rộng hơn popup tỉnh để biểu đồ đủ chỗ (LineChart tối thiểu 280 px).
const WIDE_KINDS = new Set(['marine', 'flood']);
const POPUP_WIDTH = { NORMAL: [290, 320], WIDE: [340, 360] };

/** Trạng thái tải ({ data, loading, error }) -> khóa ngắn để đo lại popup lật xuống khi nội dung đổi. */
const stateKey = (s) => [s?.data, s?.loading, s?.error].map(Boolean).join('|');

/**
 * Popup của đối tượng đang chọn, được ghi nhớ: react-leaflet gọi popup.update() (kèm autoPan) mỗi khi children đổi,
 * nếu tạo mới mỗi lần render (vd. do moveend) sẽ thành vòng lặp pan -> render -> pan.
 * Popup tỉnh có thêm mục "48 giờ tới" (regionAdvisory, tải sau khi mở), ngôi sao yêu thích (favorite) và giá trị lớp tại
 * giờ dự báo đang xem của thanh thời gian (forecast). Popup bão / điểm biển / trạm lũ lấy đối tượng mới nhất theo id
 * (storms / marine / floods: { byId, ... }); chuỗi chi tiết của điểm biển / trạm lũ (series) tải khi mở.
 */
export function useSelectionPopup({
  map,
  selection,
  setSelection,
  provinceByCode,
  communeValue,
  allWeather,
  layer,
  prefs,
  canSimulate,
  regionAdvisory,
  horizonHours,
  favorite,
  forecast,
  showAlerts,
  storms,
  marine,
  floods,
}) {
  const navigate = useNavigate();
  // Vị trí (phía trên / lật xuống) tính một lần lúc mở popup, không tính lại khi nội dung đổi (vd. cảnh báo tải xong).
  const placementRef = useRef({ token: null, place: null });

  return useMemo(() => {
    if (!selection) {
      placementRef.current = { token: null, place: null }; // mở lại (vd. bấm ghim tìm kiếm) thì tính lại vị trí
      return null;
    }
    const goForecast = (code) => navigate(withRegion(ROUTES.FORECAST, code));
    const close = () => setSelection(null);
    const [minWidth, maxWidth] = WIDE_KINDS.has(selection.kind) ? POPUP_WIDTH.WIDE : POPUP_WIDTH.NORMAL;
    if (placementRef.current.token !== selection.token) {
      placementRef.current = { token: selection.token, place: popupPlacement(map, selection.latlng, maxWidth) };
    }
    const { place } = placementRef.current;
    // Popup lật xuống đặt offset theo chiều cao nội dung: đo lại khi phần tải sau đổi trạng thái (đang tải -> có dữ liệu).
    const contentKey =
      selection.kind === 'province'
        ? stateKey(regionAdvisory)
        : selection.kind === 'marine'
          ? stateKey(marine?.series)
          : selection.kind === 'flood'
            ? stateKey(floods?.series)
            : '';
    const anchorY = selection.kind === 'place' ? -30 : 7;
    const props = {
      position: selection.latlng,
      closeButton: false,
      // Mọi popup đều autoPan, chừa khoảng dưới thanh tìm kiếm nổi (tìm kiếm/định vị: popup mở sau khi bay xong).
      // Popup lật xuống: bật autoPan sau khi đã đặt đúng offset (tránh kéo bản đồ theo vị trí phía trên).
      autoPan: !place.flip,
      autoPanPaddingTopLeft: place.padTop,
      autoPanPaddingBottomRight: place.padBottom || [16, 40],
      maxWidth,
      minWidth,
      maxHeight: place.maxHeight,
      offset: [0, anchorY],
      className: `prov-popup-wrap${place.flip ? ' is-below' : ''}${WIDE_KINDS.has(selection.kind) ? ' map-popup--wide' : ''}`,
      // Lật xuống dưới điểm neo: cần chiều cao thật của popup (sau khi nội dung render) để đặt offset.
      ref: place.flip
        ? (popupLayer) => {
            if (!popupLayer || popupLayer._wfFlipKey === contentKey) return;
            popupLayer._wfFlipKey = contentKey;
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
            commune={selection.commune ? { ...selection.commune, value: communeValue } : null}
            metrics={allWeather.byCode[province.code]}
            observedAt={allWeather.data?.observedAt}
            stale={allWeather.data?.stale}
            layer={layer}
            prefs={prefs}
            advisory={regionAdvisory}
            horizonHours={horizonHours}
            favorite={favorite}
            forecast={forecast?.time ? { time: forecast.time, value: forecast.valueOf(province.code) } : null}
            showAlerts={showAlerts}
            onClose={close}
            onForecast={() => goForecast(province.code)}
            onSimulate={canSimulate ? () => navigate(withRegion(ROUTES.SIMULATION, province.code)) : undefined}
          />
        </Popup>
      );
    }
    if (selection.kind === 'storm') {
      const storm = storms?.byId?.[selection.id];
      if (!storm) return null;
      return (
        <Popup key={selection.token} {...props}>
          <StormPopup storm={storm} prefs={prefs} source={storms.source} onClose={close} />
        </Popup>
      );
    }
    if (selection.kind === 'marine') {
      const point = marine?.byId?.[selection.id];
      if (!point) return null;
      return (
        <Popup key={selection.token} {...props}>
          <MarinePopup point={point} series={marine.series} prefs={prefs} onClose={close} />
        </Popup>
      );
    }
    if (selection.kind === 'flood') {
      const station = floods?.byId?.[selection.id];
      if (!station) return null;
      return (
        <Popup key={selection.token} {...props}>
          <FloodPopup station={station} series={floods.series} generatedAt={floods.generatedAt} onClose={close} />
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
  }, [
    selection,
    provinceByCode,
    communeValue,
    allWeather.byCode,
    allWeather.data,
    layer,
    prefs,
    canSimulate,
    navigate,
    regionAdvisory,
    horizonHours,
    favorite,
    forecast,
    showAlerts,
    storms,
    marine,
    floods,
  ]);
}
