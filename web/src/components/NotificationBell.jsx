import { useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useMarkAllRead, useMarkRead, useNotifications } from '../api/notifications';
import { formatDateTime } from '../utils/format';
import Button from './Button';
import { QueryState } from './States';

const PAGE = 20;
const MAX = 100; // Giới hạn của backend.

export default function NotificationBell() {
  const location = useLocation();
  const panelRef = useRef(null);
  const [limit, setLimit] = useState(PAGE);
  const query = useNotifications(limit);
  const markRead = useMarkRead();
  const markAllRead = useMarkAllRead();
  const unread = query.data?.meta.unread ?? 0;

  function open(notification) {
    panelRef.current.hidePopover();
    if (!notification.readAt) markRead.mutate(notification._id);
  }

  return (
    <>
      <button type="button" className="bell" popoverTarget="notifications"
        aria-label={unread ? `Thông báo, ${unread} chưa đọc` : 'Thông báo'}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7 2.5 7h-17S6 15 6 9M10 20a2.2 2.2 0 0 0 4 0" />
        </svg>
        {unread > 0 && <span className="bell-count" aria-hidden="true">{unread > 99 ? '99+' : unread}</span>}
      </button>
      <section ref={panelRef} id="notifications" className="notifications" popover="auto" aria-label="Thông báo"
        onToggle={(event) => event.newState === 'open' && query.refetch()}>
        <div className="panel-head">
          <h2>Thông báo</h2>
          {unread > 0 && (
            <Button variant="secondary" loading={markAllRead.isPending} onClick={() => markAllRead.mutate()}>Đánh dấu đã đọc hết</Button>
          )}
        </div>
        <QueryState query={query} empty={<p className="work-empty">Chưa có thông báo nào.</p>}>
          {({ data, meta }) => (
            <>
              <ul>
                {data.map((n) => (
                  <li key={n._id}>
                    <Link to={`/bookings/${n.bookingId}`} state={{ from: location.pathname + location.search }}
                      className={n.readAt ? undefined : 'is-unread'} onClick={() => open(n)}>
                      <span className="cell-title">{!n.readAt && <span className="sr-only">Chưa đọc: </span>}{n.title}</span>
                      <span>{n.body}</span>
                      <span className="cell-note">{formatDateTime(n.createdAt)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              {meta.total > data.length && limit < MAX && (
                <Button variant="secondary" loading={query.isFetching} onClick={() => setLimit(limit + PAGE)}>Xem thêm</Button>
              )}
            </>
          )}
        </QueryState>
      </section>
    </>
  );
}
