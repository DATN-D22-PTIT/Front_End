import { useRef, useState } from 'react';
import { AutoComplete } from 'primereact/autocomplete';
import { geoApi } from '@/services/geoApi';

const GROUPS = [
  { type: 'PROVINCE', label: 'Tỉnh/thành', icon: 'pi pi-map' },
  { type: 'COMMUNE', label: 'Xã/phường', icon: 'pi pi-building' },
  { type: 'LANDMARK', label: 'Địa danh', icon: 'pi pi-flag' },
  { type: 'POI', label: 'Địa điểm', icon: 'pi pi-map-marker' },
  { type: 'ADDRESS', label: 'Địa chỉ', icon: 'pi pi-directions' },
];
const MIN_LENGTH = 2;

/** Gom kết quả theo loại, giữ thứ tự xếp hạng của backend trong từng nhóm. */
function groupItems(items = []) {
  return GROUPS.map((g) => ({ ...g, items: items.filter((it) => (it.type || 'POI') === g.type) })).filter(
    (g) => g.items.length > 0,
  );
}

const isCanceled = (err) => err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError' || err?.name === 'AbortError';

/**
 * Ô tìm kiếm trên bản đồ (UC2.2): gõ để nhận gợi ý (/geo/search/suggest, trễ 300 ms, tối thiểu 2 ký tự,
 * hủy request cũ); nhấn Enter để tìm đầy đủ (/geo/search, có Nominatim).
 *
 * @param getBias  () => {lat, lon} tâm bản đồ hiện tại để ưu tiên kết quả gần
 * @param onPick   (item) => void
 */
export default function MapSearch({ getBias, onPick, onError }) {
  const [value, setValue] = useState('');
  const [groups, setGroups] = useState([]);
  const acRef = useRef(null);
  const controller = useRef(null);
  const fullNext = useRef(false);
  const fullQuery = useRef(null); // truy vấn đang/đã tìm đầy đủ, bỏ qua gợi ý trùng
  const picked = useRef(false);

  const complete = async ({ query }) => {
    const q = (query || '').trim();
    const full = fullNext.current;
    fullNext.current = false;
    if (q.length < MIN_LENGTH) {
      setGroups([]);
      return;
    }
    if (!full && fullQuery.current === q) {
      setGroups((g) => [...g]); // kết thúc trạng thái "đang tìm" của AutoComplete
      return;
    }
    controller.current?.abort();
    const c = new AbortController();
    controller.current = c;
    fullQuery.current = full ? q : null;
    try {
      const bias = getBias?.();
      if (full) {
        const data = await geoApi.search(q, { limit: 10, signal: c.signal });
        if (c.signal.aborted) return;
        setGroups(groupItems(data?.items));
        return;
      }
      const opts = { limit: 8, lat: bias?.lat, lon: bias?.lon, signal: c.signal };
      // Hai pha: kết quả nội bộ hiện ngay, kết quả đầy đủ (thêm Photon) thay vào khi có.
      let shownLocal = false;
      let fullDone = false;
      const local = geoApi
        .suggest(q, { ...opts, source: 'local' })
        .then((data) => {
          if (c.signal.aborted || fullDone || !data?.items?.length) return;
          shownLocal = true;
          setGroups(groupItems(data.items));
        })
        .catch(() => {});
      let data;
      try {
        data = await geoApi.suggest(q, opts);
      } catch (err) {
        await local;
        if (shownLocal && !isCanceled(err)) return; // đã có kết quả nội bộ, bỏ qua lỗi nguồn ngoài
        throw err;
      }
      fullDone = true;
      if (c.signal.aborted) return;
      setGroups(groupItems(data?.items));
    } catch (err) {
      if (isCanceled(err)) return;
      if (full) fullQuery.current = null;
      setGroups([]);
      onError?.(err);
    }
  };

  const onKeyUp = (e) => {
    if (e.key !== 'Enter') return;
    if (picked.current) {
      picked.current = false;
      return;
    }
    const q = (typeof value === 'string' ? value : value?.name || '').trim();
    if (q.length < MIN_LENGTH) return;
    fullNext.current = true;
    acRef.current?.search(e, q, 'dropdown');
  };

  return (
    <AutoComplete
      ref={acRef}
      value={value}
      suggestions={groups}
      completeMethod={complete}
      field="name"
      optionGroupLabel="label"
      optionGroupChildren="items"
      minLength={MIN_LENGTH}
      delay={300}
      placeholder="Tìm tỉnh, xã/phường, địa danh, địa điểm..."
      onChange={(e) => setValue(e.value)}
      onSelect={(e) => {
        picked.current = true;
        setValue(e.value?.name || '');
        onPick(e.value);
      }}
      onKeyUp={onKeyUp}
      onClear={() => setGroups([])}
      showEmptyMessage
      emptyMessage="Không tìm thấy - nhấn Enter để tìm rộng hơn"
      optionGroupTemplate={(g) => (
        <div className="map-search__group">
          <i className={g.icon} />
          <span>{g.label}</span>
        </div>
      )}
      itemTemplate={(it) => (
        <div className="map-search__item">
          <span className="map-search__name">{it.name}</span>
          {it.subtitle && <span className="map-search__sub">{it.subtitle}</span>}
        </div>
      )}
      scrollHeight="360px"
      panelClassName="map-search-panel"
      inputClassName="w-full"
      className="w-full"
      aria-label="Tìm địa điểm trên bản đồ"
    />
  );
}
