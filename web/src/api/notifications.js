import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../components/Toast';
import { BOOKINGS_KEY } from './bookings';
import { api } from './client';

const NOTIFICATIONS_KEY = ['notifications'];
const REFRESH_MS = 60_000;

// meta.unread là tổng số chưa đọc, kể cả những thông báo ngoài `limit`.
export const useNotifications = (limit) =>
  useQuery({
    queryKey: [...NOTIFICATIONS_KEY, limit],
    queryFn: ({ signal }) => api.get('/notifications', { params: { limit }, signal }),
    refetchInterval: REFRESH_MS,
    placeholderData: keepPreviousData,
  });

export function useMarkRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.put(`/notifications/${id}/read`),
    // Có thông báo nghĩa là đơn vừa thay đổi, nên trang đơn đang mở cũng phải tải lại.
    onMutate: () => queryClient.invalidateQueries({ queryKey: BOOKINGS_KEY }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
  });
}

export function useMarkAllRead() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: () => api.put('/notifications/read-all'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
    onError: (error) => toast(error.message, 'error'),
  });
}
