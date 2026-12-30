import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthProvider';
import { useToast } from '../components/Toast';
import { BOOKINGS_KEY } from './bookings';
import { api } from './client';

export const NOTIFICATIONS_PAGE = 20;
const NOTIFICATIONS_KEY = ['notifications'];
const REFRESH_MS = 60_000;

// meta.unread là tổng số chưa đọc, kể cả những thông báo ngoài `limit`. Chỉ tự tải lại khi ứng dụng đang mở.
export function useNotifications(limit = NOTIFICATIONS_PAGE) {
  const { user } = useAuth();
  return useQuery({
    queryKey: [...NOTIFICATIONS_KEY, limit],
    queryFn: ({ signal }) => api.get('/notifications', { params: { limit }, signal }),
    enabled: Boolean(user),
    refetchInterval: REFRESH_MS,
    placeholderData: keepPreviousData,
  });
}

export function useMarkRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.put(`/notifications/${id}/read`),
    // Có thông báo nghĩa là đơn vừa thay đổi, nên dữ liệu đơn đã lưu đệm cũng phải tải lại.
    onMutate: () => { queryClient.invalidateQueries({ queryKey: BOOKINGS_KEY }); },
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
