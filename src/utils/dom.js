/** Giá trị biến CSS (token màu của theme) tại thời điểm gọi; đổi theo sáng/tối. */
export const cssVar = (name, fallback = '') =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
