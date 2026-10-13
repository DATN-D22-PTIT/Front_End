import { Skeleton } from 'primereact/skeleton';

/** Khung xương của một thông báo trong lúc tải danh sách. */
export default function NotificationCardSkeleton() {
  return (
    <div className="notif-card notif-card--skeleton" aria-hidden="true">
      <div className="notif-card__main">
        <Skeleton width="40px" height="40px" borderRadius="12px" />
        <div className="notif-card__text">
          <Skeleton width="55%" height="14px" />
          <Skeleton width="90%" height="12px" />
          <Skeleton width="35%" height="10px" />
        </div>
      </div>
    </div>
  );
}
