import { Link } from 'react-router';
import { useBookings } from '../api/bookings';
import { useAuth } from '../auth/AuthProvider';
import { QueryState } from '../components/States';
import { formatRange } from '../utils/format';
import { LOCATION_LABEL, POSITION_LABEL } from '../utils/labels';

const myShift = (booking, user) => booking.crew.find((m) => m.staffId === user._id);

// Mỗi nhóm là một trạng thái đơn. mine: đơn ở trạng thái đó có phải việc của người này không.
const GROUPS = [
  { status: 'confirmed', title: 'Sắp chụp', empty: 'Không có buổi chụp nào sắp tới.', mine: myShift },
  { status: 'shot', title: 'Cần tải ảnh', empty: 'Không có đơn nào chờ tải ảnh.', mine: () => true },
  { status: 'editing', title: 'Cần chỉnh', empty: 'Không có đơn nào chờ chỉnh ảnh.', mine: (b, user) => b.editorId === user._id },
];

function WorkGroup({ group, user }) {
  const query = useBookings(
    { status: group.status, limit: 100 },
    {
      select: ({ data, ...rest }) => ({
        ...rest,
        data: data.filter((b) => group.mine(b, user)).sort((a, b) => a.startAt.localeCompare(b.startAt)),
      }),
    }
  );
  return (
    <section>
      <h2>{group.title}{query.data?.data.length ? ` (${query.data.data.length})` : ''}</h2>
      <QueryState query={query} empty={<p className="work-empty">{group.empty}</p>}>
        {({ data }) => (
          <ul className="work-list">
            {data.map((b) => (
              <li key={b._id}>
                <Link to={`/bookings/${b._id}`} state={{ from: '/my-work' }}>
                  <span className="cell-title">{formatRange(b.startAt, b.endAt)}</span>
                  <span>{b.packageSnapshot.name}, {b.customer.fullName}</span>
                  <span>{b.address || LOCATION_LABEL[b.locationType]}</span>
                  <span className="cell-note">
                    {b.code}, bạn phụ trách {(POSITION_LABEL[myShift(b, user)?.position] ?? POSITION_LABEL.editor).toLowerCase()}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </QueryState>
    </section>
  );
}

export default function MyWorkPage() {
  const { user } = useAuth();
  return (
    <>
      <h1>Việc của tôi</h1>
      <div className="work">
        {GROUPS.map((group) => <WorkGroup key={group.status} group={group} user={user} />)}
      </div>
    </>
  );
}
