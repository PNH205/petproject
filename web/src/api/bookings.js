import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../components/Toast';
import { api } from './client';

// Mọi truy vấn về đơn, kể cả ảnh và lịch, bắt đầu bằng khóa này để một lần làm mới là đủ.
export const BOOKINGS_KEY = ['bookings'];
const AVAILABLE_KEY = ['available-staff'];

export const useBookings = (params, options) =>
  useQuery({
    queryKey: [...BOOKINGS_KEY, 'list', params],
    queryFn: ({ signal }) => api.get('/bookings', { params, signal }),
    ...options,
  });

export const useBooking = (id) =>
  useQuery({
    queryKey: [...BOOKINGS_KEY, 'detail', id],
    queryFn: ({ signal }) => api.get(`/bookings/${id}`, { signal }),
  });

// Lịch ekip. Dùng chung khóa với đơn vì duyệt, đổi lịch hay hủy đơn đều làm lịch thay đổi.
export const useSchedules = (params) =>
  useQuery({
    queryKey: [...BOOKINGS_KEY, 'schedule', params],
    queryFn: ({ signal }) => api.get('/schedules', { params, signal }),
  });

// Các khoản tiền và tổng hợp của một đơn, chỉ admin gọi được từ website.
export const usePayments = (bookingId) =>
  useQuery({
    queryKey: [...BOOKINGS_KEY, 'payments', bookingId],
    queryFn: ({ signal }) => api.get(`/bookings/${bookingId}/payments`, { signal }),
  });

export const useBookingLogs = (bookingId) =>
  useQuery({
    queryKey: [...BOOKINGS_KEY, 'logs', bookingId],
    queryFn: ({ signal }) => api.get(`/bookings/${bookingId}/logs`, { signal }),
  });

// Thống kê của admin, from và to dạng YYYY-MM-DD.
export const useStats = (params) =>
  useQuery({
    queryKey: [...BOOKINGS_KEY, 'stats', params],
    queryFn: ({ signal }) => api.get('/stats/overview', { params, signal }),
  });

// startAt, endAt là Date; thiếu hoặc ngược thứ tự thì chưa hỏi backend.
export function useAvailableStaff({ startAt, endAt, excludeBookingId }) {
  const enabled = Boolean(startAt && endAt && endAt > startAt);
  const params = { startAt: startAt?.toISOString(), endAt: endAt?.toISOString(), excludeBookingId };
  return useQuery({
    queryKey: [...AVAILABLE_KEY, params],
    queryFn: ({ signal }) => api.get('/schedules/available-staff', { params, signal }),
    enabled,
  });
}

// Người chỉnh ảnh không chiếm khung giờ chụp nên không cần rảnh, chỉ cần đang hoạt động.
export const useEditors = () =>
  useQuery({
    queryKey: ['users', 'editors'],
    queryFn: ({ signal }) => api.get('/users', { params: { role: 'staff', position: 'editor', limit: 100 }, signal }),
    select: ({ data }) => data.filter((user) => user.isActive),
  });

/**
 * Thao tác trên một đơn. Xong thì tải lại đơn từ backend rồi mới báo thành công và gọi onDone.
 * Gặp 409 thì số liệu đang hiển thị đã cũ nên cũng tải lại; nếu do trạng thái đã đổi thì báo và gọi onDone.
 */
export function useBookingAction({ mutationFn, success, onDone }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const reload = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: BOOKINGS_KEY }),
      queryClient.invalidateQueries({ queryKey: AVAILABLE_KEY }),
    ]);

  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await reload();
      toast(success);
      onDone?.();
    },
    onError: async (error) => {
      if (error.status !== 409) return;
      const reloaded = reload();
      if (error.code !== 'INVALID_STATUS') return;
      await reloaded;
      toast(error.message, 'error');
      onDone?.();
    },
  });
}
