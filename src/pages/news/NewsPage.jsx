import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import { newsApi } from '@/services/newsApi';
import { NEWS_LIMIT, NEWS_REFRESH_MS, NEWS_SKELETON_CARDS } from '@/constants/news';
import { formatDate, formatDateTime, formatWeekday } from '@/utils/format';
import { getErrorMessage } from '@/utils/apiError';
import PageHeader from '@/components/ui/PageHeader';
import NewsCard from './components/NewsCard';
import NewsCardSkeleton from './components/NewsCardSkeleton';
import './NewsPage.css';

const SKELETONS = Array.from({ length: NEWS_SKELETON_CARDS }, (_, i) => i);

/** Khóa ngày theo giờ máy người xem, vd. "2026-12-03". */
const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Nhóm bài (đã sắp mới nhất trước) theo ngày đăng, giữ thứ tự. */
function groupByDay(items) {
  const groups = [];
  for (const a of items) {
    const date = a.publishedAt ? new Date(a.publishedAt) : null;
    const key = date ? dayKey(date) : 'unknown';
    const last = groups[groups.length - 1];
    if (last?.key === key) last.items.push(a);
    else groups.push({ key, date, items: [a] });
  }
  return groups;
}

/** "Hôm nay" / "Hôm qua" / "Thứ Hai, 01/12/2026". */
function dayLabel(date, t) {
  if (!date) return t('unknownDay');
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (dayKey(date) === dayKey(today)) return t('today');
  if (dayKey(date) === dayKey(yesterday)) return t('yesterday');
  const weekday = formatWeekday(date, 'long');
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, ${formatDate(date)}`;
}

/**
 * Tin thời tiết: bài báo điện tử về thời tiết (đọc từ RSS của các báo, lưu 7 ngày), mới nhất trước. Chỉ hiển thị tiêu đề,
 * mô tả ngắn và ảnh do RSS cung cấp; bấm để đọc bài gốc trên trang báo. Tự tải lại định kỳ khi trang đang mở.
 */
export default function NewsPage() {
  const { t } = useTranslation('news');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const controller = useRef(null);

  const load = useCallback(async ({ silent = false } = {}) => {
    controller.current?.abort();
    const ctrl = new AbortController();
    controller.current = ctrl;
    if (!silent) setLoading(true);
    try {
      const res = await newsApi.weather({ limit: NEWS_LIMIT, signal: ctrl.signal });
      setData(res);
      setError(null);
    } catch (err) {
      if (ctrl.signal.aborted) return;
      if (!silent) setError(err);
    } finally {
      if (!ctrl.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(() => load({ silent: true }), NEWS_REFRESH_MS);
    return () => {
      clearInterval(timer);
      controller.current?.abort();
    };
  }, [load]);

  const items = data?.items ?? [];
  const sources = data?.sources ?? [];

  let content;
  if (loading && !data) {
    content = (
      <div role="status" aria-label={t('common:state.loading')}>
        {SKELETONS.map((i) => (
          <NewsCardSkeleton key={i} />
        ))}
      </div>
    );
  } else if (error && !data) {
    content = (
      <div className="news-empty" role="alert">
        <i className="pi pi-exclamation-circle" aria-hidden="true" />
        <b>{t('loadError')}</b>
        <span>{getErrorMessage(error)}</span>
        <Button label={t('common:actions.retry')} icon="pi pi-refresh" size="small" outlined onClick={() => load()} />
      </div>
    );
  } else if (!items.length) {
    content = (
      <div className="news-empty">
        <i className="pi pi-inbox" aria-hidden="true" />
        <b>{t('empty')}</b>
        <span>{t('emptyHint')}</span>
      </div>
    );
  } else {
    content = groupByDay(items).map((g) => (
      <section key={g.key} className="news-day" aria-label={dayLabel(g.date, t)}>
        <h2 className="news-day__title">
          {dayLabel(g.date, t)}
          <span className="news-day__count">{t('dayCount', { count: g.items.length })}</span>
        </h2>
        <div className="news-day__items">
          {g.items.map((a) => (
            <NewsCard key={a.id} article={a} />
          ))}
        </div>
      </section>
    ));
  }

  return (
    <div className="page news-page">
      <PageHeader
        title={t('title')}
        subtitle={t('subtitle')}
        actions={<Button label={t('refresh')} icon="pi pi-refresh" outlined loading={loading && !!data} onClick={() => load()} />}
      />

      {sources.length > 0 && (
        <p className="news-note">
          <i className="pi pi-info-circle" aria-hidden="true" />
          <span>
            {t('sourceNote', { sources: sources.join(', ') })}
            {data?.fetchedAt && ` ${t('updatedAt', { time: formatDateTime(new Date(data.fetchedAt)) })}`}
          </span>
        </p>
      )}

      <section className="panel news-list" aria-busy={loading}>
        {content}
      </section>
    </div>
  );
}
