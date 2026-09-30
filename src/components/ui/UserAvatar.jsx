import { Avatar } from 'primereact/avatar';

function initials(name = '') {
  const parts = name.trim().split(/\s+/);
  return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0]?.[0] || '?').toUpperCase();
}

export default function UserAvatar({ user, size = 'normal' }) {
  if (user?.avatarUrl) {
    return <Avatar image={user.avatarUrl} shape="circle" size={size} imageAlt={user.fullName} />;
  }
  return (
    <Avatar
      label={initials(user?.fullName)}
      shape="circle"
      size={size}
      style={{ backgroundColor: 'var(--primary-color)', color: '#fff' }}
    />
  );
}
