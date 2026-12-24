import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import Button from '../components/Button';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';
import { EmptyState, QueryState } from '../components/States';
import { ActiveBadge } from '../components/StatusBadge';
import Table from '../components/Table';
import { useToast } from '../components/Toast';
import { formatDuration, formatMoney } from '../utils/format';
import { PACKAGE_CATEGORY } from '../utils/labels';
import { readPage } from '../utils/pageParam';
import PackageFormDialog from './PackageFormDialog';

function DeactivateDialog({ pkg, onClose }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const deactivate = useMutation({
    mutationFn: () => api.delete(`/packages/${pkg._id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['packages'] });
      toast(`Đã ngừng bán gói ${pkg.name}`);
      onClose();
    },
  });
  return (
    <ConfirmDialog open danger title={`Ngừng bán gói ${pkg.name}?`} confirmLabel="Ngừng bán"
      loading={deactivate.isPending} onConfirm={() => deactivate.mutate()} onClose={onClose}>
      <p>Khách sẽ không thấy và không đặt được gói này. Đơn đã đặt không bị ảnh hưởng, và bạn có thể bán lại bất cứ lúc nào.</p>
      {deactivate.error && <p className="notice notice-error" role="alert">{deactivate.error.message}</p>}
    </ConfirmDialog>
  );
}

export default function PackagesPage() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = readPage(searchParams);
  const [dialog, setDialog] = useState(null); // { type: 'form' | 'deactivate', pkg }
  const closeDialog = () => setDialog(null);

  const packages = useQuery({
    queryKey: ['packages', { page }],
    queryFn: ({ signal }) => api.get('/packages', { params: { includeInactive: true, page }, signal }),
  });
  const resell = useMutation({
    mutationFn: (pkg) => api.put(`/packages/${pkg._id}`, { isActive: true }),
    onSuccess: ({ data }) => {
      queryClient.invalidateQueries({ queryKey: ['packages'] });
      toast(`Đã bán lại gói ${data.name}`);
    },
    onError: (error) => toast(error.message, 'error'),
  });

  const columns = [
    {
      key: 'name',
      header: 'Gói chụp',
      render: (pkg) => (
        <div className="package-cell">
          {pkg.coverImage?.url ? <img className="thumb" src={pkg.coverImage.url} alt="" loading="lazy" /> : <span className="thumb" />}
          <div>
            <p className="cell-title">{pkg.name}</p>
            <p className="cell-note">{PACKAGE_CATEGORY[pkg.category]}, {formatDuration(pkg.durationMinutes)}</p>
          </div>
        </div>
      ),
    },
    { key: 'price', header: 'Giá', align: 'right', render: (pkg) => formatMoney(pkg.price) },
    {
      key: 'photos',
      header: 'Ảnh và lượt sửa',
      render: (pkg) => (
        <div className="nowrap">
          <p>{pkg.includedPhotos} ảnh, {pkg.maxRevisions} lượt sửa</p>
          <p className="cell-note">Thêm {formatMoney(pkg.extraPhotoPrice)}/ảnh</p>
        </div>
      ),
    },
    { key: 'status', header: 'Trạng thái', render: (pkg) => <ActiveBadge active={pkg.isActive} on="Đang bán" off="Ngừng bán" /> },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (pkg) => (
        <div className="row-actions">
          <Button variant="secondary" aria-label={`Sửa gói ${pkg.name}`} onClick={() => setDialog({ type: 'form', pkg })}>Sửa</Button>
          {pkg.isActive ? (
            <Button variant="secondary" aria-label={`Ngừng bán gói ${pkg.name}`} onClick={() => setDialog({ type: 'deactivate', pkg })}>Ngừng bán</Button>
          ) : (
            <Button variant="secondary" aria-label={`Bán lại gói ${pkg.name}`} loading={resell.isPending && resell.variables._id === pkg._id}
              onClick={() => resell.mutate(pkg)}>Bán lại</Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="page-head">
        <h1>Gói chụp</h1>
        <Button onClick={() => setDialog({ type: 'form' })}>Thêm gói</Button>
      </div>
      <QueryState query={packages} empty={<EmptyState title="Không có gói chụp nào"><p>Gói bạn thêm sẽ hiện ở đây.</p></EmptyState>}>
        {({ data, meta }) => (
          <>
            <Table caption="Danh sách gói chụp" columns={columns} rows={data} />
            <Pagination meta={meta} onChange={(next) => setSearchParams({ page: next })} />
          </>
        )}
      </QueryState>
      {dialog?.type === 'form' && <PackageFormDialog pkg={dialog.pkg} onClose={closeDialog} />}
      {dialog?.type === 'deactivate' && <DeactivateDialog pkg={dialog.pkg} onClose={closeDialog} />}
    </>
  );
}
