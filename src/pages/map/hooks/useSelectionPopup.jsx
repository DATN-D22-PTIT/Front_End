import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Popup } from 'react-leaflet';
import { ROUTES } from '@/constants/routes';
import ProvincePopup from '@/pages/map/components/ProvincePopup';
import PlacePopup from '@/pages/map/components/PlacePopup';
import { flipBelow, popupPlacement } from '@/pages/map/utils/popupPlacement';

/**
 * Popup của đối tượng đang chọn, được ghi nhớ: react-leaflet gọi popup.update() (kèm autoPan) mỗi khi children đổi,
 * nếu tạo mới mỗi lần render (vd. do moveend) sẽ thành vòng lặp pan -> render -> pan.
 */
export function useSelectionPopup({ map, selection, setSelection, provinceByCode, communeValue, allWeather, layer, prefs, canSimulate }) {
  const navigate = useNavigate();

  return useMemo(() => {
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
            commune={selection.commune ? { ...selection.commune, value: communeValue } : null}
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
  }, [selection, provinceByCode, communeValue, allWeather.byCode, allWeather.data, layer, prefs, canSimulate, navigate]);
}
