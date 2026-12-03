import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NEWS_RELATIVE_MINUTES } from '@/constants/news';
import { formatDateTime, timeAgo } from '@/utils/format';

function publishedLabel(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const minutes = Math.floor((Date.now() - d.getTime()) / 60000);
  return minutes >= 0 && minutes < NEWS_RELATIVE_MINUTES ? timeAgo(minutes) : formatDateTime(d);
}

/**
 * Một bài báo: tiêu đề, ảnh thu nhỏ (nếu RSS có), mô tả ngắn, tên báo và giờ đăng. Bấm mở bài gốc ở tab mới; nội dung bài
 * không được chép về hệ thống.
 */
export default function NewsCard({ article }) {
  const { t } = useTranslation('news');
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = article.imageUrl && !imageFailed;

  return (
    <article className="news-card">
      <a className="news-card__link" href={article.link} target="_blank" rel="noopener noreferrer">
        <h3 className="news-card__title">{article.title}</h3>
        <div className={`news-card__body${showImage ? '' : ' news-card__body--text'}`}>
          {showImage && (
            <img
              className="news-card__image"
              src={article.imageUrl}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
            />
          )}
          {article.summary && <p className="news-card__summary">{article.summary}</p>}
        </div>
      </a>
      <div className="news-card__meta">
        <span className="news-card__source">{article.source}</span>
        <span aria-hidden="true">·</span>
        <time dateTime={article.publishedAt}>{publishedLabel(article.publishedAt)}</time>
        <a className="news-card__read" href={article.link} target="_blank" rel="noopener noreferrer">
          {t('readOn', { source: article.source })} <i className="pi pi-external-link" aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}
