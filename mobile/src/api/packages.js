import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { api } from './client';

export const PACKAGES_KEY = ['packages'];
// Gói chụp ai cũng xem được nên không bị xóa khỏi bộ đệm khi đăng xuất.
const meta = { public: true };

export const nextPage = ({ meta: { page, limit, total } }) => (page * limit < total ? page + 1 : undefined);

export const usePackages = (category) =>
  useInfiniteQuery({
    queryKey: [...PACKAGES_KEY, 'list', category],
    queryFn: ({ pageParam, signal }) => api.get('/packages', { params: { category, page: pageParam }, signal }),
    initialPageParam: 1,
    getNextPageParam: nextPage,
    // Gói mới thêm giữa hai lần tải làm lệch trang, nên bỏ gói đã có ở trang trước.
    select: ({ pages }) => ({ data: [...new Map(pages.flatMap((p) => p.data).map((pkg) => [pkg._id, pkg])).values()] }),
    meta,
  });

export const usePackage = (id) =>
  useQuery({
    queryKey: [...PACKAGES_KEY, 'detail', id],
    queryFn: ({ signal }) => api.get(`/packages/${id}`, { signal }),
    meta,
  });
