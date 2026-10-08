import i18n from '@/locales/i18n';
import { FLOOD_LEVELS } from '../constants/flood';
import { WAVE_SCALE } from '../constants/marine';
import { MAP_OVERLAYS, OVERLAY_ITEMS } from '../constants/overlays';
import { STORM_CATEGORIES } from '../constants/storm';
import { floodTone } from './flood';
import { categoryTone } from './storm';

const iconOf = (key) => OVERLAY_ITEMS.find((o) => o.key === key)?.icon;

/**
 * Mô tả chú giải các lớp phủ đang bật (dịch tại thời điểm gọi): bão / ATNĐ (màu theo cấp, nét đường đi, vùng ảnh hưởng),
 * sóng biển (thang độ cao sóng), lũ sông (mức tương đối); note hiện khi rê chuột. Dùng cho chú giải góc trái dưới bản đồ.
 *
 * @param shown  { storms, marine, floods }: lớp nào đang bật VÀ có dữ liệu để vẽ (bão: có ít nhất một cơn đang hoạt động)
 * @returns [{ key, icon, title, items?: [{ key, label, swatch, className? }], scale?, note? }]
 */
export function overlayLegends(shown) {
  const t = (key, opts) => i18n.t(`map:${key}`, opts);
  const out = [];
  if (shown.storms) {
    out.push({
      key: MAP_OVERLAYS.STORMS,
      icon: iconOf(MAP_OVERLAYS.STORMS),
      title: t('legend.storms.title'),
      items: [
        ...STORM_CATEGORIES.map((c) => ({
          key: c,
          label: t(`storm.categoriesShort.${c}`),
          swatch: 'dot',
          className: `map-storm-c--${categoryTone(c)}`,
        })),
        { key: 'past', label: t('legend.storms.past'), swatch: 'line' },
        { key: 'forecast', label: t('legend.storms.forecast'), swatch: 'dash' },
        { key: 'cone', label: t('legend.storms.cone'), swatch: 'cone' },
      ],
    });
  }
  if (shown.marine) {
    out.push({
      key: MAP_OVERLAYS.MARINE,
      icon: iconOf(MAP_OVERLAYS.MARINE),
      title: t('legend.marine.title'),
      scale: WAVE_SCALE,
      note: t('legend.marine.note'),
    });
  }
  if (shown.floods) {
    out.push({
      key: MAP_OVERLAYS.FLOODS,
      icon: iconOf(MAP_OVERLAYS.FLOODS),
      title: t('legend.floods.title'),
      items: FLOOD_LEVELS.map((l) => ({ key: l, label: t(`flood.levelsShort.${l}`), swatch: 'square', className: `map-flood-l--${floodTone(l)}` })),
      note: t('legend.floods.note'),
    });
  }
  return out;
}
