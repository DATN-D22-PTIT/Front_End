import { Skeleton } from 'primereact/skeleton';

/** Khung xương của một bài trong lúc tải danh sách. */
export default function NewsCardSkeleton() {
  return (
    <div className="news-card" aria-hidden="true">
      <Skeleton width="70%" height="18px" className="news-card__title" />
      <div className="news-card__body">
        <Skeleton width="180px" height="108px" />
        <div className="news-card__summary">
          <Skeleton width="100%" height="12px" />
          <Skeleton width="90%" height="12px" />
          <Skeleton width="60%" height="12px" />
        </div>
      </div>
    </div>
  );
}
