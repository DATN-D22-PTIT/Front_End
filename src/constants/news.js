/** Trang Tin thời tiết (bài báo điện tử đọc từ RSS qua service1). */

/** Số bài lấy mỗi lần (backend giới hạn theo app.news.max-items). */
export const NEWS_LIMIT = 60;

/** Tải lại danh sách định kỳ khi trang đang mở (backend đọc RSS mỗi 15 phút). */
export const NEWS_REFRESH_MS = 5 * 60 * 1000;

/** Bài đăng trong khoảng này hiển thị "x phút / giờ trước", cũ hơn hiển thị ngày giờ. */
export const NEWS_RELATIVE_MINUTES = 24 * 60;

export const NEWS_SKELETON_CARDS = 4;
