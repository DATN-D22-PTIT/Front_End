import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import L from 'leaflet';
import { Marker, useMap } from 'react-leaflet';
import { BADGE_PLACEMENTS } from '../../constants/advisory';
import { MAP_PANES } from '../../constants/mapPanes';
import {
  BADGE_SIZE,
  advisoryTitle,
  advisoryType,
  badgeAnchor,
  badgeBox,
  boxesIntersect,
  isBadgeLevel,
  levelTone,
  sovereigntyBoxes,
} from '../../utils/advisory';

const iconCache = new Map();

/** Icon huy hiệu: icon loại cảnh báo nặng nhất của tỉnh, nền màu theo mức (không số đếm). */
function badgeIcon(type, level, placement) {
  const key = `${type}:${level}:${placement}`;
  if (!iconCache.has(key)) {
    iconCache.set(
      key,
      L.divIcon({
        className: 'adv-badge-icon',
        html: `<span class="adv-badge adv-bg--${levelTone(level)}"><i class="${advisoryType(type).icon}" aria-hidden="true"></i></span>`,
        iconSize: BADGE_SIZE,
        iconAnchor: badgeAnchor(placement),
      }),
    );
  }
  return iconCache.get(key);
}

/**
 * Huy hiệu cảnh báo trên bản đồ (bật / tắt ở Lớp dữ liệu › Mở rộng › Hiển thị): MỘT huy hiệu mỗi tỉnh có cảnh báo mức WARNING / DANGER
 * (không bao giờ INFO như sương mù), màu theo mức nặng nhất, icon của cảnh báo nặng nhất; pane MAP_PANES.ADVISORIES, dưới
 * nhãn chủ quyền. Bấm (hoặc Tab + Enter) để mở popup tỉnh; số cảnh báo nằm trong tooltip. visible = false (đang xem mức
 * xã) thì ẩn hết.
 * Huy hiệu đặt lệch lên trên - sang phải tâm tỉnh; chạm khung chữ nhãn chủ quyền (Hoàng Sa, Trường Sa, Biển Đông) ở mức
 * zoom hiện tại thì thử sang trái (BADGE_PLACEMENTS), vẫn chạm thì không vẽ.
 *
 * @param groups          cảnh báo gom theo tỉnh, đã lọc theo bộ lọc của thẻ Cảnh báo (utils/advisory.groupByRegion)
 * @param provinceByCode  { mã: { name, lat, lon } } - tâm tỉnh
 * @param labels          nhãn chủ quyền của cấu hình bản đồ (text hoặc textKey, minZoom)
 */
export default function AdvisoryBadges({ groups, provinceByCode, labels, zoom, visible, onSelect }) {
  const map = useMap();
  const { t } = useTranslation('map');

  const shownLabels = useMemo(
    () =>
      (labels || [])
        .filter((l) => zoom == null || l.minZoom == null || zoom >= l.minZoom)
        .map((l) => ({ ...l, text: l.text || (l.textKey ? t(l.textKey) : '') })),
    [labels, zoom, t],
  );

  const badges = useMemo(() => {
    if (!visible || zoom == null) return [];
    const project = (latlng) => map.project(latlng, zoom);
    const boxes = sovereigntyBoxes(shownLabels, project);
    return groups
      .filter((g) => isBadgeLevel(g.level))
      .map((g) => {
        const p = provinceByCode[g.regionCode];
        if (!p || !Number.isFinite(p.lat) || !Number.isFinite(p.lon)) return null;
        const pt = project([p.lat, p.lon]);
        const placement = BADGE_PLACEMENTS.find((pl) => !boxes.some((b) => boxesIntersect(b, badgeBox(pt, pl))));
        if (!placement) return null;
        return { group: g, lat: p.lat, lon: p.lon, name: g.regionName || p.name, placement };
      })
      .filter(Boolean);
  }, [visible, zoom, groups, provinceByCode, shownLabels, map]);

  return badges.map(({ group, lat, lon, name, placement }) => {
    const top = group.items[0];
    const count = group.items.filter((it) => isBadgeLevel(it.level)).length;
    const title =
      count > 1
        ? t('advisory.badgeMany', { name, title: advisoryTitle(top), count })
        : t('advisory.badgeOne', { name, title: advisoryTitle(top) });
    return (
      <Marker
        // title/alt chỉ gán khi tạo marker: đổi ngôn ngữ / nội dung thì tạo lại
        key={`${group.regionCode}|${top.type}|${top.level}|${title}`}
        position={[lat, lon]}
        icon={badgeIcon(top.type, top.level, placement)}
        pane={MAP_PANES.ADVISORIES.name}
        title={title}
        alt={title}
        riseOnHover
        eventHandlers={{ click: () => onSelect(group.regionCode) }}
      />
    );
  });
}
