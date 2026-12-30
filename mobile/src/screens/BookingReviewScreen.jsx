import { useQueryClient } from '@tanstack/react-query';
import { useBookingAction } from '../api/bookings';
import { api } from '../api/client';
import { PACKAGES_KEY, usePackage } from '../api/packages';
import Button from '../components/Button';
import Card, { Fact } from '../components/Card';
import Notice from '../components/Notice';
import Page from '../components/Page';
import { QueryState } from '../components/States';
import { useToast } from '../components/Toast';
import { toInput } from '../utils/bookingForm';
import { formatDate, formatDuration, formatMoney } from '../utils/format';
import { LOCATION_LABEL, SLOT_LABEL } from '../utils/labels';

export default function BookingReviewScreen({ route, navigation }) {
  const { packageId, form } = route.params;
  const query = usePackage(packageId);
  const queryClient = useQueryClient();
  const toast = useToast();
  const input = toInput(form);

  const send = useBookingAction({
    mutationFn: () => api.post('/bookings', { ...input, packageId }),
    success: 'Đã gửi yêu cầu chụp',
    // Bỏ biểu mẫu khỏi lịch sử để nút quay lại không mở lại đơn đã gửi.
    onDone: (booking) => navigation.reset({
      index: 1,
      routes: [{ name: 'Tabs', params: { screen: 'Bookings' } }, { name: 'Booking', params: { id: booking._id } }],
    }),
  });

  const submit = () => send.mutate(undefined, {
    onError: (error) => {
      if (error.code === 'PACKAGE_UNAVAILABLE') {
        queryClient.invalidateQueries({ queryKey: PACKAGES_KEY });
        toast(error.message, 'error');
        navigation.popTo('Tabs', { screen: 'Home' });
      } else if (Object.keys(error.fieldErrors ?? {}).length > 0) {
        navigation.popTo('BookingForm', { packageId, errors: error.fieldErrors });
      }
    },
  });

  return (
    <QueryState query={query}>
      {({ data: pkg }) => (
        <Page refetch={query.refetch} footer={<Button onPress={submit} loading={send.isPending}>Gửi yêu cầu</Button>}>
          {send.error && (
            <Notice tone="error">
              {send.error.status === 0
                ? `${send.error.message}. Nếu mạng ngắt giữa chừng, hãy xem mục Đơn của tôi trước khi gửi lại để tránh trùng đơn.`
                : send.error.message}
            </Notice>
          )}
          <Card title={pkg.name}>
            <Fact label="Thời lượng" value={formatDuration(pkg.durationMinutes)} />
            <Fact label="Ảnh đi kèm" value={`${pkg.includedPhotos} ảnh`} />
          </Card>
          <Card title="Yêu cầu của bạn">
            <Fact label="Ngày chụp" value={`${formatDate(input.preferredDate)}, buổi ${SLOT_LABEL[input.preferredSlot].toLowerCase()}`} />
            <Fact label="Địa điểm" value={LOCATION_LABEL[input.locationType]} />
            {input.address && <Fact label="Địa chỉ" value={input.address} />}
            <Fact label="Số người" value={input.peopleCount} />
            {input.customerNote ? <Fact label="Ghi chú" value={input.customerNote} /> : null}
          </Card>
          <Card title="Chi phí">
            <Fact label="Giá gói" value={formatMoney(pkg.price)} strong />
            <Fact label="Tiền cọc" value={formatMoney(pkg.depositAmount)} />
          </Card>
          <Notice>Bạn chưa cần trả tiền lúc này. Studio sẽ chốt giờ chụp chính thức khi duyệt đơn, sau đó bạn có thể trả tiền cọc.</Notice>
        </Page>
      )}
    </QueryState>
  );
}
