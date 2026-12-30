import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BOOKINGS_KEY, fetchAll } from './bookings';
import { api } from './client';

const photosKey = (bookingId) => [...BOOKINGS_KEY, 'photos', bookingId];

// Các ảnh đang lưu lựa chọn: mã ảnh → { saved, wanted }.
const jobs = new Map();

// Lấy hết thông tin ảnh để lọc và đếm đúng; file ảnh chỉ tải khi cuộn tới.
export const usePhotos = (bookingId, options) =>
  useQuery({
    queryKey: photosKey(bookingId),
    queryFn: async ({ signal }) => {
      const { data } = await fetchAll(`/bookings/${bookingId}/photos`, signal);
      // Lựa chọn đang lưu dở mới hơn dữ liệu vừa tải.
      return { data: data.map((photo) => ({ ...photo, ...jobs.get(photo._id)?.wanted })) };
    },
    ...options,
  });

// Hủy lượt tải đang chạy trước khi sửa bộ đệm, vì nó có thể trả về dữ liệu cũ hơn và ghi đè thay đổi này.
async function patchPhoto(queryClient, bookingId, id, changes) {
  const queryKey = photosKey(bookingId);
  await queryClient.cancelQueries({ queryKey });
  queryClient.setQueryData(queryKey, (old) =>
    old && { ...old, data: old.data.map((photo) => (photo._id === id ? { ...photo, ...changes } : photo)) });
}

/**
 * Trả hàm lưu lựa chọn của một ảnh: đổi giao diện ngay, lưu sau.
 * Chạm nhiều lần liên tiếp thì mỗi lúc chỉ gửi một yêu cầu, xong mới gửi lựa chọn mới nhất,
 * nên kết quả cuối luôn khớp lần chạm cuối. Lưu lỗi thì trả ảnh về trạng thái đã lưu gần nhất và gọi onError.
 */
export function useSaveSelection(bookingId, onError) {
  const queryClient = useQueryClient();

  return async function save(photo, { selected, selectionNote = '' }) {
    const wanted = { selected, selectionNote: selected ? selectionNote : '' };
    const running = jobs.get(photo._id);
    const job = running ?? { saved: { selected: photo.selected, selectionNote: photo.selectionNote } };
    job.wanted = wanted;
    jobs.set(photo._id, job);
    await patchPhoto(queryClient, bookingId, photo._id, wanted);
    if (running) return;

    let sending;
    let failure;
    do {
      sending = job.wanted;
      try {
        const { data } = await api.put(`/photos/${photo._id}/selection`, {
          selected: sending.selected, note: sending.selectionNote,
        });
        job.saved = { selected: data.selected, selectionNote: data.selectionNote };
        failure = null;
      } catch (error) {
        failure = error;
      }
    } while (job.wanted !== sending);

    jobs.delete(photo._id);
    await patchPhoto(queryClient, bookingId, photo._id, job.saved);
    if (failure) onError(failure);
    // Phí tạm tính của đơn do backend tính lại; 409 nghĩa là đơn đã đổi trạng thái.
    queryClient.invalidateQueries({ queryKey: [...BOOKINGS_KEY, 'detail', bookingId] });
  };
}

export const hasUnsavedSelections = () => jobs.size > 0;

// Đánh dấu hoặc bỏ đánh dấu ảnh cần sửa; chờ backend trả lời rồi mới đổi giao diện vì ghi chú là bắt buộc.
export function useSetRevision(bookingId) {
  const queryClient = useQueryClient();
  return async (photo, revision) => {
    const { data } = await api.put(`/photos/${photo._id}/revision`, revision);
    await patchPhoto(queryClient, bookingId, photo._id, { revision: data.revision });
    return data;
  };
}
