import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import L from 'leaflet';
import { Marker, useMap } from 'react-leaflet';
import { BADGE_PLACEMENTS } from '../constants/advisory';
import { MAP_PANES } from '../constants/mapPanes';
import {
  advisoryTitle,
  advisoryType,
  badgeAnchor,
  badgeBox,
  badgeSize,
  boxesIntersect,
  isBadgeLevel,
  levelTone,
  sovereigntyBoxes,
} from '../utils/advisory';

const iconCache = new Map();

/** Icon huy hiệu: icon loại cảnh báo nặng nhất (+ số cảnh báo nếu từ 2), nền màu theo mức. */
function badgeIcon(type, level, count, placement) {
  const key = `${type}:${level}:${count}:${placement}`;
  if (!iconCache.has(key)) {
    const tone = levelTone(level);
    const icon = advisoryType(type).icon;
    iconCache.set(
      key,
      L.divIcon({
        className: 'adv-badge-icon',
        html: `<span class="adv-badge adv-bg--${tone}"><i class="${icon}" aria-hidden="true"></i>${count > 1 ? `<b>${count}</b>` : ''}</span>`,
        iconSize: badgeSize(count),
        iconAnchor: badgeAnchor(count, placement),
      }),
    );
  }
  return iconCache.get(key);
}

/**
 * Huy hiệu cảnh báo tại tâm các tỉnh có cảnh báo mức WARNING / DANGER (pane MAP_PANES.ADVISORIES, dưới nhãn chủ quyền);
 * bấm (hoặc Tab + Enter) để mở popup tỉnh. visible = false (đang xem mức xã) thì ẩn hết.
 * Huy hiệu đặt lệch lên trên - sang phải tâm tỉnh; chạm khung chữ nhãn chủ quyền (Hoàng Sa, Trường Sa, Biển Đông) ở mức
 * zoom hiện tại thì thử sang trái (BADGE_PLACEMENTS), vẫn chạm thì không vẽ.
 *
 * @param groups          cảnh báo gom theo tỉnh (useAdvisories().groups)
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
        const placement = BADGE_PLACEMENTS.find(
          (pl) => !boxes.some((b) => boxesIntersect(b, badgeBox(pt, g.items.length, pl))),
        );
        if (!placement) return null;
        return { group: g, lat: p.lat, lon: p.lon, name: g.regionName || p.name, placement };
      })
      .filter(Boolean);
  }, [visible, zoom, groups, provinceByCode, shownLabels, map]);

  return badges.map(({ group, lat, lon, name, placement }) => {
    const top = group.items[0];
    const count = group.items.length;
    const title =
      count > 1
        ? t('advisory.badgeMany', { name, title: advisoryTitle(top), count })
        : t('advisory.badgeOne', { name, title: advisoryTitle(top) });
    return (
      <Marker
        // title/alt chỉ gán khi tạo marker: đổi ngôn ngữ / nội dung thì tạo lại
        key={`${group.regionCode}|${top.type}|${top.level}|${count}|${title}`}
        position={[lat, lon]}
        icon={badgeIcon(top.type, top.level, count, placement)}
        pane={MAP_PANES.ADVISORIES.name}
        title={title}
        alt={title}
        riseOnHover
        eventHandlers={{ click: () => onSelect(group.regionCode) }}
      />
    );
  });
}
