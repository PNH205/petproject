import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { useBookingAction } from '../api/bookings';
import { api } from '../api/client';
import { downloadDraft, usePhotos } from '../api/photos';
import Button from '../components/Button';
import ConfirmDialog from '../components/ConfirmDialog';
import ErrorNotice from '../components/ErrorNotice';
import Pagination from '../components/Pagination';
import { EmptyState, QueryState } from '../components/States';
import { useToast } from '../components/Toast';
import { formatMoney } from '../utils/format';

const PAGE_SIZE = 30;
const ACCEPT = 'image/jpeg,image/png';

const needsRevision = (photo) => photo.revision.requested;
const isFinished = (photo) => Boolean(photo.final) && !needsRevision(photo);

// Chia trang tại chỗ; danh sách ngắn lại thì về trang cuối còn ảnh.
function Paged({ photos, children }) {
  const [wanted, setWanted] = useState(1);
  const page = Math.min(wanted, Math.max(1, Math.ceil(photos.length / PAGE_SIZE)));
  return (
    <>
      {children(photos.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE))}
      <Pagination meta={{ page, limit: PAGE_SIZE, total: photos.length }} onChange={setWanted} />
    </>
  );
}

// Bấm vào ảnh thì mở bản lớn ở tab mới.
function Preview({ image, label }) {
  return (
    <a className="photo-image" href={image.largeUrl} target="_blank" rel="noreferrer">
      <img src={image.thumbUrl} alt={label} loading="lazy" />
    </a>
  );
}

const Progress = ({ item }) =>
  item.status === 'uploading' && item.progress >= 1 ? (
    <span className="cell-note">Đang lưu ảnh</span>
  ) : (
    <progress value={item.progress} aria-label={`Tiến độ tải ${item.name}`}>{Math.round(item.progress * 100)}%</progress>
  );

function FilePicker({ label, multiple = false, disabled = false, variant = 'secondary', onPick }) {
  const inputRef = useRef(null);
  return (
    <>
      <Button variant={variant} disabled={disabled} onClick={() => inputRef.current.click()}>{label}</Button>
      <input ref={inputRef} type="file" hidden accept={ACCEPT} multiple={multiple}
        onChange={(event) => {
          onPick([...event.target.files]);
          event.target.value = ''; // Để chọn lại đúng file vừa chọn vẫn được nhận.
        }} />
    </>
  );
}

function UploadPanel({ drafts }) {
  const [dragging, setDragging] = useState(false);
  const { items } = drafts;
  const failed = items.filter((item) => item.status === 'error');
  const active = items.filter((item) => item.status === 'queued' || item.status === 'uploading');
  const retryable = failed.filter((item) => item.retryable);
  const done = items.filter((item) => item.status === 'done').length;
  const addFiles = (files) => drafts.add(files.map((file) => ({ file })));

  return (
    <section className="panel">
      <div className={dragging ? 'dropzone is-over' : 'dropzone'}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          addFiles([...event.dataTransfer.files]);
        }}
      >
        <p>Kéo thả ảnh vào đây hoặc</p>
        <FilePicker label="Chọn ảnh" multiple onPick={addFiles} />
        <p className="field-hint">JPEG hoặc PNG, tối đa 10 MB mỗi ảnh</p>
      </div>
      {items.length > 0 && (
        <>
          <div className="panel-head">
            <p role="status">Đã tải {done}/{items.length} ảnh{failed.length > 0 && `, ${failed.length} ảnh lỗi`}</p>
            {failed.length > 0 && (
              <div className="row-actions">
                <Button variant="secondary" onClick={() => drafts.dismiss(failed.map((item) => item.id))}>Bỏ ảnh lỗi</Button>
                {retryable.length > 0 && <Button variant="secondary" onClick={() => drafts.retry(retryable.map((item) => item.id))}>Thử lại {retryable.length} ảnh</Button>}
              </div>
            )}
          </div>
          <ul className="upload-list">
            {[...failed, ...active].map((item) => (
              <li key={item.id}>
                <span className="upload-name">{item.name}</span>
                {item.status === 'error' ? (
                  <>
                    <span className="field-error">{item.error}</span>
                    {item.retryable && <Button variant="secondary" aria-label={`Thử lại ${item.name}`} onClick={() => drafts.retry([item.id])}>Thử lại</Button>}
                  </>
                ) : item.status === 'queued' ? <span className="cell-note">Đang chờ</span> : <Progress item={item} />}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function DeletePhotoDialog({ photo, onClose }) {
  const remove = useBookingAction({ mutationFn: () => api.delete(`/photos/${photo._id}`), success: `Đã xóa ảnh ${photo.fileName}`, onDone: onClose });
  return (
    <ConfirmDialog open danger title={`Xóa ảnh ${photo.fileName}?`} confirmLabel="Xóa ảnh" loading={remove.isPending}
      onConfirm={() => remove.mutate()} onClose={onClose}>
      <p>Ảnh bị xóa hẳn khỏi album và kho lưu trữ.</p>
      {remove.error && <ErrorNotice error={remove.error} />}
    </ConfirmDialog>
  );
}

// renderExtra: phần dưới mỗi ảnh, tùy trạng thái đơn.
function AlbumGrid({ photos, renderExtra }) {
  return (
    <Paged photos={photos}>
      {(visible) => (
        <ul className="photo-grid">
          {visible.map((photo) => (
            <li key={photo._id} className={photo.selected ? 'is-selected' : undefined}>
              <Preview image={photo.draft} label={`Ảnh nháp ${photo.fileName}`} />
              <p className="photo-name">{photo.fileName}</p>
              {renderExtra(photo)}
            </li>
          ))}
        </ul>
      )}
    </Paged>
  );
}

// Đơn ở shot: tải và xóa ảnh nháp.
function DraftAlbum({ booking, drafts, onOpenDialog }) {
  const query = usePhotos(booking._id);
  const [deleting, setDeleting] = useState(null);
  const required = booking.packageSnapshot.includedPhotos;
  const uploaded = query.data?.data.length;
  const missing = uploaded === undefined ? null : Math.max(0, required - uploaded);
  return (
    <>
      <UploadPanel drafts={drafts} />
      <div className="album-head">
        <h2>Album nháp{uploaded !== undefined && ` (${uploaded} ảnh)`}</h2>
        <div className="album-submit">
          {missing > 0 && <span>Còn thiếu {missing} ảnh so với {required} ảnh của gói</span>}
          <Button disabled={missing !== 0 || drafts.busy} onClick={() => onOpenDialog('publish-draft')}>Gửi album cho khách</Button>
        </div>
      </div>
      <QueryState query={query} empty={<EmptyState title="Album chưa có ảnh nào" />}>
        {({ data }) => (
          <AlbumGrid photos={data} renderExtra={(photo) => (
            <Button variant="secondary" aria-label={`Xóa ảnh ${photo.fileName}`} onClick={() => setDeleting(photo)}>Xóa</Button>
          )} />
        )}
      </QueryState>
      {deleting && <DeletePhotoDialog photo={deleting} onClose={() => setDeleting(null)} />}
    </>
  );
}

// Đơn ở selecting: khách đang chọn, studio chỉ xem.
function SelectingAlbum({ booking }) {
  const query = usePhotos(booking._id);
  const { selectedCount, includedPhotos, extraPhotoCount, extraAmount } = booking.selection;
  return (
    <>
      <div className="album-head">
        <h2>Khách đã chọn {selectedCount} ảnh</h2>
        <p>Gói có {includedPhotos} ảnh{extraPhotoCount > 0 && `, vượt ${extraPhotoCount} ảnh, phí tạm tính ${formatMoney(extraAmount)}`}</p>
      </div>
      <QueryState query={query} empty={<EmptyState title="Album chưa có ảnh nào" />}>
        {({ data }) => (
          <AlbumGrid photos={data} renderExtra={(photo) => photo.selected && (
            <>
              <p><span className="badge badge-violet">Khách chọn</span></p>
              {photo.selectionNote && <p className="photo-note">{photo.selectionNote}</p>}
            </>
          )} />
        )}
      </QueryState>
    </>
  );
}

const FILTERS = [
  { key: 'all', label: 'Tất cả', match: () => true },
  { key: 'unedited', label: 'Chưa chỉnh', match: (photo) => !photo.final },
  { key: 'revision', label: 'Cần sửa', match: needsRevision },
];

function EditStatus({ photo }) {
  if (needsRevision(photo)) return <span className="badge badge-amber">Cần sửa</span>;
  return photo.final ? <span className="badge badge-green">Đã chỉnh</span> : <span className="badge badge-gray">Chưa chỉnh</span>;
}

// Ảnh nháp và bản chỉnh cạnh nhau, kèm ghi chú của khách. children là các nút thao tác.
function PhotoRow({ photo, status, children }) {
  return (
    <li className="photo-row">
      <figure>
        <Preview image={photo.draft} label={`Bản nháp ${photo.fileName}`} />
        <figcaption>Bản nháp</figcaption>
      </figure>
      <figure>
        {photo.final ? <Preview image={photo.final} label={`Bản chỉnh ${photo.fileName}`} /> : <div className="photo-image photo-missing">Chưa có</div>}
        <figcaption>Bản chỉnh{photo.final?.version > 1 && ` (lần ${photo.final.version})`}</figcaption>
      </figure>
      <div className="photo-info">
        <p className="cell-title">{photo.fileName}</p>
        {status && <p>{status}</p>}
        {needsRevision(photo) && <p className="notice">Khách yêu cầu sửa: {photo.revision.note}</p>}
        {photo.selectionNote && <p className="photo-note">Ghi chú khi chọn: {photo.selectionNote}</p>}
        {children}
      </div>
    </li>
  );
}

function EditActions({ photo, finals }) {
  const toast = useToast();
  const [downloading, setDownloading] = useState(false);
  const item = finals.items.find((i) => i.photoId === photo._id && i.status !== 'done');
  const uploading = item && item.status !== 'error';

  async function download() {
    setDownloading(true);
    try {
      await downloadDraft(photo);
    } catch (error) {
      toast(error.message, 'error');
    }
    setDownloading(false);
  }

  return (
    <>
      <div className="photo-actions">
        <Button variant="secondary" loading={downloading} onClick={download}>Tải ảnh gốc</Button>
        <FilePicker label={photo.final ? 'Thay bản chỉnh' : 'Nộp bản chỉnh'} disabled={uploading}
          onPick={([file]) => file && finals.add([{ file, photoId: photo._id }])} />
      </div>
      {uploading && <p className="upload-line">{item.name} {item.status === 'queued' ? <span className="cell-note">Đang chờ</span> : <Progress item={item} />}</p>}
      {item?.status === 'error' && (
        <div className="upload-line" role="alert">
          <span className="field-error">{item.name}: {item.error}</span>
          {item.retryable && <Button variant="secondary" onClick={() => finals.retry([item.id])}>Thử lại</Button>}
        </div>
      )}
    </>
  );
}

// Đơn ở editing: danh sách ảnh khách chọn, ảnh cần sửa đứng đầu.
function EditingAlbum({ booking, finals, onOpenDialog }) {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const canEdit = isAdmin || booking.editorId === user._id;
  const [filterKey, setFilterKey] = useState('all');
  const query = usePhotos(booking._id, { selected: true });
  const filter = FILTERS.find((f) => f.key === filterKey);
  return (
    <QueryState query={query} empty={<EmptyState title="Khách chưa chọn ảnh nào" />}>
      {({ data }) => {
        const finished = data.filter(isFinished).length;
        const remaining = data.length - finished;
        const visible = data.filter(filter.match).sort((a, b) => needsRevision(b) - needsRevision(a));
        return (
          <>
            <div className="album-head">
              <h2>Đã chỉnh {finished}/{data.length} ảnh</h2>
              {canEdit && (
                <div className="album-submit">
                  {remaining > 0 && <span>Còn {remaining} ảnh chưa xong</span>}
                  {/* T7: chỉ mở lại được khi chưa có bản chỉnh nào. */}
                  {isAdmin && !data.some((photo) => photo.final) && (
                    <Button variant="secondary" disabled={finals.busy} onClick={() => onOpenDialog('reopen-selection')}>Mở lại chọn ảnh</Button>
                  )}
                  <Button disabled={remaining > 0 || finals.busy} onClick={() => onOpenDialog('publish-final')}>Gửi album hoàn thiện</Button>
                </div>
              )}
            </div>
            <progress className="album-progress" value={finished} max={data.length} aria-label="Tiến độ chỉnh ảnh" />
            <div className="filters" role="group" aria-label="Lọc ảnh">
              {FILTERS.map((f) => (
                <Button key={f.key} variant="secondary" aria-pressed={f === filter} onClick={() => setFilterKey(f.key)}>
                  {f.label} ({data.filter(f.match).length})
                </Button>
              ))}
            </div>
            {visible.length ? (
              <Paged key={filterKey} photos={visible}>
                {(page) => (
                  <ul className="photo-rows">
                    {page.map((photo) => (
                      <PhotoRow key={photo._id} photo={photo} status={<EditStatus photo={photo} />}>
                        {canEdit && <EditActions photo={photo} finals={finals} />}
                      </PhotoRow>
                    ))}
                  </ul>
                )}
              </Paged>
            ) : (
              <EmptyState title="Không có ảnh nào trong nhóm này" />
            )}
          </>
        );
      }}
    </QueryState>
  );
}

// Từ reviewing trở đi: chỉ xem, so sánh hai bản.
function FinalAlbum({ booking }) {
  const query = usePhotos(booking._id, { selected: true });
  return (
    <QueryState query={query} empty={<EmptyState title="Album không có ảnh nào" />}>
      {({ data }) => (
        <>
          <div className="album-head"><h2>Album hoàn thiện ({data.length} ảnh)</h2></div>
          <Paged photos={data}>
            {(page) => (
              <ul className="photo-rows">
                {page.map((photo) => (
                  <PhotoRow key={photo._id} photo={photo} status={needsRevision(photo) ? <EditStatus photo={photo} /> : null} />
                ))}
              </ul>
            )}
          </Paged>
        </>
      )}
    </QueryState>
  );
}

const NO_ALBUM = {
  pending: 'Đơn chưa được duyệt', confirmed: 'Buổi chụp chưa hoàn thành', rejected: 'Đơn không có ảnh', cancelled: 'Đơn không có ảnh',
};

// uploads nằm ở trang chi tiết đơn để việc tải không dừng khi chuyển tab.
export default function BookingPhotosTab({ booking, uploads, onOpenDialog }) {
  // Thả ảnh trượt ra ngoài khung thì trình duyệt sẽ mở file và rời trang.
  useEffect(() => {
    const ignore = (event) => event.preventDefault();
    window.addEventListener('dragover', ignore);
    window.addEventListener('drop', ignore);
    return () => {
      window.removeEventListener('dragover', ignore);
      window.removeEventListener('drop', ignore);
    };
  }, []);

  if (NO_ALBUM[booking.status]) {
    return (
      <EmptyState title={NO_ALBUM[booking.status]}>
        {booking.status === 'confirmed' && <p>Bấm "Đã chụp xong" sau buổi chụp để bắt đầu tải ảnh.</p>}
      </EmptyState>
    );
  }
  if (booking.status === 'shot') return <DraftAlbum booking={booking} drafts={uploads.drafts} onOpenDialog={onOpenDialog} />;
  if (booking.status === 'selecting') return <SelectingAlbum booking={booking} />;
  if (booking.status === 'editing') return <EditingAlbum booking={booking} finals={uploads.finals} onOpenDialog={onOpenDialog} />;
  return <FinalAlbum booking={booking} />;
}
