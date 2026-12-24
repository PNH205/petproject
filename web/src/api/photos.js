import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../components/Toast';
import { useUploadQueue } from '../utils/useUploadQueue';
import { BOOKINGS_KEY } from './bookings';
import { api } from './client';

const PAGE_LIMIT = 100;
const BATCH_SIZE = 6; // Backend nhận tối đa 10; lô nhỏ thì mất mạng phải tải lại ít hơn.
const MAX_FILE_NAME = 255; // Backend cắt tên dài hơn mức này.

// Lấy hết album để lọc, sắp xếp và đếm tại chỗ; đây chỉ là thông tin ảnh, file ảnh tải dần khi cuộn tới.
async function fetchPhotos(bookingId, selected, signal) {
  const photos = [];
  for (let page = 1; ; page += 1) {
    const { data, meta } = await api.get(`/bookings/${bookingId}/photos`, { params: { selected, page, limit: PAGE_LIMIT }, signal });
    photos.push(...data);
    if (!data.length || photos.length >= meta.total) return { data: photos };
  }
}

// selected: true để chỉ lấy ảnh khách chọn.
export const usePhotos = (bookingId, { selected } = {}) =>
  useQuery({
    queryKey: [...BOOKINGS_KEY, 'photos', bookingId, { selected }],
    queryFn: ({ signal }) => fetchPhotos(bookingId, selected, signal),
  });

// Gửi kèm mã của từng ảnh: khi kết nối đứt, người dùng thử lại hoặc trình duyệt tự gửi lại đều không tạo ảnh trùng.
async function sendDrafts(bookingId, batch, options) {
  const body = new FormData();
  for (const item of batch) {
    body.append('photoIds', item.id);
    body.append('photos', item.file, item.name);
  }
  const { data } = await api.post(`/bookings/${bookingId}/photos`, body, options);
  const errors = new Map(data.errors.map((error) => [error.fileName, error.message]));
  return batch.map((item) => errors.get(item.name.slice(0, MAX_FILE_NAME)) ?? null);
}

async function sendFinal([item], options) {
  const body = new FormData();
  body.append('photo', item.file, item.name);
  await api.put(`/photos/${item.photoId}/final`, body, options);
  return [null];
}

// Hai hàng đợi của một đơn: ảnh nháp theo lô, bản chỉnh từng ảnh một.
export function usePhotoUploads(bookingId) {
  const queryClient = useQueryClient();
  const toast = useToast();
  function onBatchEnd(error) {
    queryClient.invalidateQueries({ queryKey: BOOKINGS_KEY });
    if (error?.code === 'INVALID_STATUS') toast(error.message, 'error');
  }
  const drafts = useUploadQueue({ batchSize: BATCH_SIZE, send: (batch, options) => sendDrafts(bookingId, batch, options), onBatchEnd });
  const finals = useUploadQueue({ batchSize: 1, send: sendFinal, onBatchEnd });
  return { drafts, finals, busy: drafts.busy || finals.busy };
}

// Xin URL ngay lúc bấm vì URL chỉ có hạn vài phút. Tải qua blob để giữ tên file gốc, kho ảnh không giữ tên này.
export async function downloadDraft(photo) {
  const { data } = await api.get(`/photos/${photo._id}/download`, { params: { type: 'draft' } });
  let blob;
  try {
    const response = await fetch(data.url);
    if (!response.ok) throw new Error();
    blob = await response.blob();
  } catch {
    throw new Error(`Không tải được ảnh ${photo.fileName}, vui lòng thử lại`);
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = photo.fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60 * 1000);
}
