import { useTranslation } from 'react-i18next';
import { Dropdown } from 'primereact/dropdown';
import UnderlineTabs from '@/components/ui/UnderlineTabs';
import { NOTIFICATION_SETTING_TYPES, NOTIFICATION_STATUS, NOTIFICATION_TYPE_ALL } from '@/constants/notifications';
import { notificationIcon } from '@/utils/notifications';

/**
 * Bộ lọc của trang Thông báo: thẻ Tất cả / Chưa đọc (kèm số chưa đọc) và chọn loại thông báo.
 * @param type mã loại hoặc NOTIFICATION_TYPE_ALL = mọi loại
 */
export default function NotificationsToolbar({ status, onStatusChange, type, onTypeChange, unreadCount }) {
  const { t } = useTranslation('notifications');
  const tabs = [
    { key: NOTIFICATION_STATUS.ALL, label: t('common:state.all') },
    { key: NOTIFICATION_STATUS.UNREAD, label: t('tabs.unread', { count: unreadCount }) },
  ];
  const options = [
    { value: NOTIFICATION_TYPE_ALL, label: t('list.allTypes'), icon: 'pi pi-filter' },
    ...NOTIFICATION_SETTING_TYPES.map((code) => ({ value: code, label: t(`typeNames.${code}`), icon: notificationIcon(code) })),
  ];
  const optionTemplate = (o) => (
    <span className="notif-type-option">
      <i className={o?.icon || 'pi pi-filter'} aria-hidden="true" />
      {o?.label || t('list.allTypes')}
    </span>
  );

  return (
    <div className="notif-toolbar">
      <UnderlineTabs tabs={tabs} value={status} onChange={onStatusChange} />
      <Dropdown
        value={type}
        options={options}
        optionLabel="label"
        optionValue="value"
        placeholder={t('list.allTypes')}
        aria-label={t('list.typeFilter')}
        className="notif-type-filter"
        itemTemplate={optionTemplate}
        valueTemplate={optionTemplate}
        onChange={(e) => onTypeChange(e.value ?? NOTIFICATION_TYPE_ALL)}
      />
    </div>
  );
}
