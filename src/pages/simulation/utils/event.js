import { SIM_AS_REAL } from '@/constants/simulation';
import { formatDate } from '@/utils/format';
import { toDate } from '@/utils/weatherCode';

/** Tên một đợt thời tiết có thật theo loại và ngày bắt đầu, vd. "Không khí lạnh 08/11/2026". */
export const eventName = (event, t) => `${t(`event.types.${event.type}`, { defaultValue: event.type })} ${formatDate(toDate(event.start))}`;

/** Độ mạnh khối khí: "Như thật", "Mạnh hơn 50%", "Yếu hơn 50%", "Không có khối khí lạnh". */
export function strengthLabel(strength, t) {
  if (strength === SIM_AS_REAL) return t('event.strength.asReal');
  if (strength === 0) return t('event.strength.none');
  const percent = Math.round(Math.abs(strength - SIM_AS_REAL) * 100);
  return t(strength > SIM_AS_REAL ? 'event.strength.stronger' : 'event.strength.weaker', { percent });
}

/**
 * Ngữ cảnh i18n (hậu tố khóa) của một phiên: kịch bản tự đặt so với dự báo gốc (undefined); đợt thời tiết có thật so với diễn
 * biến thực tế ('event'); chạy như thật thì kết quả là bản AI tự tái hiện ('replay').
 */
export function resultContext(session) {
  if (!session?.event) return undefined;
  return session.event.strength === SIM_AS_REAL ? 'replay' : 'event';
}
