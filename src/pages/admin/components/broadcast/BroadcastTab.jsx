import { useState } from 'react';
import BroadcastForm from './BroadcastForm';
import BroadcastList from './BroadcastList';

/** Thông báo hệ thống: soạn / gửi (trái) và danh sách đã gửi (phải); màn hẹp xếp chồng. */
export default function BroadcastTab() {
  const [version, setVersion] = useState(0);
  return (
    <div className="admin-broadcast">
      <BroadcastForm onSent={() => setVersion((v) => v + 1)} />
      <BroadcastList version={version} />
    </div>
  );
}
