import { USER_AGENT_BROWSERS, USER_AGENT_SYSTEMS } from '../constants/activity';

/**
 * Mô tả gọn User-Agent: "Chrome · Windows"; chỉ nhận ra một trong hai thì trả phần đó; không nhận ra gì thì null (nơi gọi
 * hiện '-' hoặc chuỗi gốc).
 */
export function describeUserAgent(userAgent) {
  if (!userAgent) return null;
  const browser = USER_AGENT_BROWSERS.find((b) => b.pattern.test(userAgent))?.name;
  const system = USER_AGENT_SYSTEMS.find((s) => s.pattern.test(userAgent))?.name;
  return [browser, system].filter(Boolean).join(' · ') || null;
}
