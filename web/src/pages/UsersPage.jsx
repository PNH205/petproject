import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import Button from '../components/Button';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';
import { EmptyState, QueryState } from '../components/States';
import { ActiveBadge } from '../components/StatusBadge';
import Table from '../components/Table';
import { useToast } from '../components/Toast';
import { formatDate } from '../utils/format';
import { POSITION_LABEL } from '../utils/labels';
import { readPage } from '../utils/pageParam';
import StaffFormDialog from './StaffFormDialog';

const TABS = [
  { role: 'staff', label: 'Nhân viên' },
  { role: 'customer', label: 'Khách hàng' },
];

function StatusDialog({ user, onClose }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const locking = user.isActive;
  const setStatus = useMutation({
    mutationFn: () => api.put(`/users/${user._id}/status`, { isActive: !locking }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast(`${locking ? 'Đã khóa' : 'Đã mở khóa'} tài khoản ${user.fullName}`);
      onClose();
    },
  });
  return (
    <ConfirmDialog open danger={locking} title={`${locking ? 'Khóa' : 'Mở khóa'} tài khoản ${user.fullName}?`}
      confirmLabel={locking ? 'Khóa tài khoản' : 'Mở khóa'}
      loading={setStatus.isPending} onConfirm={() => setStatus.mutate()} onClose={onClose}>
      <p>
        {locking
          ? 'Người này bị đăng xuất ngay và không đăng nhập được cho đến khi bạn mở khóa.'
          : 'Người này sẽ đăng nhập lại được bằng mật khẩu cũ.'}
      </p>
      {setStatus.error && <p className="notice notice-error" role="alert">{setStatus.error.message}</p>}
    </ConfirmDialog>
  );
}

export default function UsersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const role = searchParams.get('role') === 'customer' ? 'customer' : 'staff';
  const q = searchParams.get('q')?.trim().slice(0, 100) ?? '';
  const page = readPage(searchParams);
  const [dialog, setDialog] = useState(null); // { type: 'form' | 'status', user }
  const closeDialog = () => setDialog(null);

  const users = useQuery({
    queryKey: ['users', { role, q, page }],
    queryFn: ({ signal }) => api.get('/users', { params: { role, q, page }, signal }),
  });

  function search(event) {
    event.preventDefault();
    const text = new FormData(event.currentTarget).get('q').trim();
    setSearchParams(text ? { role, q: text } : { role });
  }

  const columns = [
    {
      key: 'fullName',
      header: 'Họ tên',
      render: (user) => (
        <>
          <p className="cell-title">{user.fullName}</p>
          <p className="cell-note">{user.email}</p>
        </>
      ),
    },
    { key: 'phone', header: 'Số điện thoại' },
    role === 'staff'
      ? { key: 'positions', header: 'Vị trí', render: (user) => user.positions.map((p) => POSITION_LABEL[p]).join(', ') }
      : { key: 'createdAt', header: 'Ngày đăng ký', render: (user) => formatDate(user.createdAt) },
    { key: 'status', header: 'Trạng thái', render: (user) => <ActiveBadge active={user.isActive} on="Hoạt động" off="Đã khóa" /> },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (user) => (
        <div className="row-actions">
          {role === 'staff' && (
            <Button variant="secondary" aria-label={`Sửa ${user.fullName}`} onClick={() => setDialog({ type: 'form', user })}>Sửa</Button>
          )}
          <Button variant="secondary" aria-label={`${user.isActive ? 'Khóa' : 'Mở khóa'} ${user.fullName}`}
            onClick={() => setDialog({ type: 'status', user })}>{user.isActive ? 'Khóa' : 'Mở khóa'}</Button>
        </div>
      ),
    },
  ];

  const empty = q ? (
    <EmptyState title="Không tìm thấy tài khoản phù hợp"><Link to={`/users?role=${role}`}>Xóa tìm kiếm</Link></EmptyState>
  ) : (
    <EmptyState title={role === 'staff' ? 'Không có nhân viên nào' : 'Không có khách hàng nào'}>
      <p>{role === 'staff' ? 'Nhân viên bạn thêm sẽ hiện ở đây.' : 'Khách tự đăng ký trên ứng dụng di động.'}</p>
    </EmptyState>
  );

  return (
    <>
      <div className="page-head">
        <h1>Tài khoản</h1>
        {role === 'staff' && <Button onClick={() => setDialog({ type: 'form' })}>Thêm nhân viên</Button>}
      </div>
      <nav className="tabs" aria-label="Loại tài khoản">
        {TABS.map((tab) => (
          <Link key={tab.role} to={`/users?role=${tab.role}`} aria-current={tab.role === role ? 'page' : undefined}>{tab.label}</Link>
        ))}
      </nav>
      <form className="search" role="search" onSubmit={search}>
        <input key={`${role}:${q}`} className="control" type="search" name="q" defaultValue={q} maxLength={100}
          aria-label="Tìm theo tên, email hoặc số điện thoại" placeholder="Tên, email hoặc số điện thoại" />
        <Button type="submit" variant="secondary">Tìm</Button>
      </form>
      <QueryState query={users} empty={empty}>
        {({ data, meta }) => (
          <>
            <Table caption={role === 'staff' ? 'Danh sách nhân viên' : 'Danh sách khách hàng'} columns={columns} rows={data} />
            <Pagination meta={meta} onChange={(next) => setSearchParams({ role, ...(q && { q }), page: next })} />
          </>
        )}
      </QueryState>
      {dialog?.type === 'form' && <StaffFormDialog staff={dialog.user} onClose={closeDialog} />}
      {dialog?.type === 'status' && <StatusDialog user={dialog.user} onClose={closeDialog} />}
    </>
  );
}
