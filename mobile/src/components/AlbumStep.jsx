import { useNavigation } from '@react-navigation/native';
import { useBooking } from '../api/bookings';
import { usePhotos } from '../api/photos';
import Button from './Button';
import { MessageState, QueryState } from './States';

/**
 * Tải đơn và ảnh cho một bước của album; đơn đã sang trạng thái khác `status` thì mời khách quay lại chi tiết đơn.
 * children là hàm nhận { booking, photos, isFetching, refetch }.
 */
export default function AlbumStep({ id, status, children }) {
  const navigation = useNavigation();
  const bookingQuery = useBooking(id);
  const booking = bookingQuery.data?.data;
  const isOpen = booking?.status === status;
  const photosQuery = usePhotos(id, { enabled: isOpen });
  const refetch = () => Promise.all([bookingQuery.refetch(), photosQuery.refetch()]);

  return (
    <QueryState query={bookingQuery}>
      {() => (isOpen ? (
        <QueryState query={photosQuery} empty={<MessageState title="Album chưa có ảnh" />}>
          {({ data: photos }) => children({ booking, photos, isFetching: bookingQuery.isFetching, refetch })}
        </QueryState>
      ) : (
        <MessageState title="Đơn đã sang bước khác" message="Mở chi tiết đơn để xem việc cần làm tiếp theo.">
          <Button onPress={() => navigation.popTo('Booking', { id })}>Xem chi tiết đơn</Button>
        </MessageState>
      ))}
    </QueryState>
  );
}
