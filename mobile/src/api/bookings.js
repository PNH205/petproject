import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../components/Toast';
import { api } from './client';

// Mọi truy vấn về đơn, kể cả ảnh và thanh toán, bắt đầu bằng khóa này để một lần làm mới là đủ.
export const BOOKINGS_KEY = ['bookings'];
const PAGE_LIMIT = 100;

// Lấy hết các trang của một danh sách có phân trang.
export async function fetchAll(path, signal) {
  const items = [];
  for (let page = 1; ; page += 1) {
    const { data, meta } = await api.get(path, { params: { page, limit: PAGE_LIMIT }, signal });
    items.push(...data);
    if (!data.length || page * PAGE_LIMIT >= meta.total) return { data: items };
  }
}

// Một khách có ít đơn nên lấy hết để chia nhóm tại chỗ.
export const useBookings = () =>
  useQuery({ queryKey: [...BOOKINGS_KEY, 'list'], queryFn: ({ signal }) => fetchAll('/bookings', signal) });

export const useBooking = (id) =>
  useQuery({
    queryKey: [...BOOKINGS_KEY, 'detail', id],
    queryFn: ({ signal }) => api.get(`/bookings/${id}`, { signal }),
  });

export const usePayments = (id) =>
  useQuery({
    queryKey: [...BOOKINGS_KEY, 'payments', id],
    queryFn: ({ signal }) => api.get(`/bookings/${id}/payments`, { signal }),
  });

// amount nằm trong khóa để số tiền đổi thì lấy mã QR mới.
export const usePaymentQr = (id, amount) =>
  useQuery({
    queryKey: [...BOOKINGS_KEY, 'qr', id, amount],
    queryFn: ({ signal }) => api.get(`/bookings/${id}/payment-qr`, { signal }),
  });

/**
 * Thao tác trên một đơn. Xong thì tải lại đơn từ backend rồi mới báo thành công và gọi onDone với dữ liệu trả về.
 * Gặp 409 thì số liệu đang hiển thị đã cũ nên cũng tải lại; nếu do trạng thái đã đổi thì báo và gọi onStale.
 * Lỗi khác nằm trong `error` để màn hình tự hiện.
 */
export function useBookingAction({ mutationFn, success, onDone, onStale = onDone }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const reload = () => queryClient.invalidateQueries({ queryKey: BOOKINGS_KEY });

  return useMutation({
    mutationFn,
    onSuccess: async ({ data }) => {
      await reload();
      if (success) toast(success);
      onDone?.(data);
    },
    onError: async (error) => {
      if (error.status !== 409) return;
      await reload();
      if (error.code !== 'INVALID_STATUS') return;
      toast(error.message, 'error');
      onStale?.();
    },
  });
}
