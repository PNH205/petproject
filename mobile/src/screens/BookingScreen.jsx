import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useBooking, useBookingAction } from '../api/bookings';
import { api } from '../api/client';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card, { Fact } from '../components/Card';
import ContactStudio from '../components/ContactStudio';
import Dialog, { PromptDialog } from '../components/Dialog';
import Page, { useRefetchOnReturn } from '../components/Page';
import { QueryState } from '../components/States';
import Timeline from '../components/Timeline';
import { text } from '../theme';
import { formatDate, formatDuration, formatMoney, formatRange } from '../utils/format';
import { LOCATION_LABEL, POSITION_LABEL, SLOT_LABEL } from '../utils/labels';

const CANCELLABLE = ['pending', 'confirmed'];
const CLOSED = ['rejected', 'cancelled'];
const payLabel = ({ type, amount }) => `${type === 'deposit' ? 'Trả tiền cọc' : 'Thanh toán'} ${formatMoney(amount)}`;

// Việc chính khách cần làm: [nhãn, màn hình]. Không có thì studio đang làm.
function mainAction({ status, payment }) {
  if (status === 'pending') return ['Sửa yêu cầu', 'BookingEdit'];
  if (status === 'selecting') return ['Chọn ảnh', 'Selection'];
  if (status === 'reviewing') return ['Duyệt album', 'Album'];
  if (status === 'delivered') return ['Xem và tải ảnh', 'Delivery'];
  return payment.due ? [payLabel(payment.due), 'Payment'] : null;
}

export default function BookingScreen({ route, navigation }) {
  const { id } = route.params;
  const [cancelling, setCancelling] = useState(false);
  const query = useBooking(id);
  useRefetchOnReturn(query.refetch);

  return (
    <QueryState query={query}>
      {({ data: booking }) => {
        const action = mainAction(booking);
        const open = (screen) => navigation.navigate(screen, { id });
        return (
          <>
            <Page refetch={query.refetch} footer={action && <Button onPress={() => open(action[1])}>{action[0]}</Button>}>
              <View style={styles.header}>
                <Badge status={booking.status} />
                <Text accessibilityRole="header" style={text.title}>{booking.packageSnapshot.name}</Text>
                <Text selectable style={text.soft}>{`Mã đơn ${booking.code}`}</Text>
              </View>
              <Card title="Tiến độ"><Timeline booking={booking} /></Card>
              <Schedule booking={booking} />
              <Payment booking={booking} showPay={action?.[1] !== 'Payment'} onOpen={() => open('Payment')} />
              <PackageFacts booking={booking} />
              {CANCELLABLE.includes(booking.status) && (
                <Button variant="link" onPress={() => setCancelling(true)}>Hủy đơn</Button>
              )}
            </Page>
            {cancelling && <CancelDialog id={id} onClose={() => setCancelling(false)} />}
          </>
        );
      }}
    </QueryState>
  );
}

function Schedule({ booking }) {
  const { startAt, endAt, crew, editor, address, customerNote } = booking;
  return (
    <Card title="Lịch chụp">
      {startAt
        ? <Fact label="Thời gian" value={formatRange(startAt, endAt)} strong />
        : <Fact label="Mong muốn" value={`${formatDate(booking.preferredDate)}, buổi ${SLOT_LABEL[booking.preferredSlot].toLowerCase()}`} />}
      <Fact label="Địa điểm" value={address || LOCATION_LABEL[booking.locationType]} />
      <Fact label="Số người" value={booking.peopleCount} />
      {customerNote ? <Fact label="Ghi chú" value={customerNote} /> : null}
      {crew.map(({ staffId, position, staff }) => (
        <Fact key={staffId} label={POSITION_LABEL[position]} value={staff?.fullName ?? '–'} />
      ))}
      {editor && <Fact label="Chỉnh ảnh" value={editor.fullName} />}
    </Card>
  );
}

function Payment({ booking: { status, payment }, showPay, onOpen }) {
  const { total, paid, remaining, overpaid, hasPending, due } = payment;
  return (
    <Card title="Thanh toán">
      <Fact label="Tổng tiền" value={formatMoney(total)} strong />
      <Fact label="Đã trả" value={formatMoney(paid)} />
      {!CLOSED.includes(status) && <Fact label="Còn thiếu" value={formatMoney(remaining)} />}
      {overpaid > 0 && <Fact label="Trả dư" value={formatMoney(overpaid)} />}
      {hasPending && <Text style={text.body}>Đang chờ studio xác nhận khoản bạn đã chuyển.</Text>}
      <Button variant="secondary" onPress={onOpen}>{due && showPay ? payLabel(due) : 'Các khoản đã ghi nhận'}</Button>
    </Card>
  );
}

function PackageFacts({ booking: { packageSnapshot: pkg, extraPhotoCount } }) {
  return (
    <Card title="Gói chụp">
      <Fact label="Giá gói" value={formatMoney(pkg.price)} />
      <Fact label="Thời lượng" value={formatDuration(pkg.durationMinutes)} />
      <Fact label="Ảnh đi kèm" value={`${pkg.includedPhotos} ảnh, thêm ${formatMoney(pkg.extraPhotoPrice)} mỗi ảnh`} />
      {extraPhotoCount > 0 && <Fact label="Ảnh thêm" value={`${extraPhotoCount} ảnh, ${formatMoney(extraPhotoCount * pkg.extraPhotoPrice)}`} />}
      <Fact label="Lượt sửa" value={`${pkg.maxRevisions} lượt`} />
    </Card>
  );
}

function CancelDialog({ id, onClose }) {
  const cancel = useBookingAction({
    mutationFn: (reason) => api.post(`/bookings/${id}/cancel`, { reason }),
    success: 'Đã hủy đơn',
    onDone: onClose,
  });
  if (cancel.error?.code === 'CANCEL_TOO_LATE') {
    return (
      <Dialog title="Không tự hủy được nữa" message={cancel.error.message} onClose={onClose}>
        <ContactStudio />
      </Dialog>
    );
  }
  return (
    <PromptDialog title="Hủy đơn này?" message="Đơn đã hủy không mở lại được." label="Lý do hủy" confirmLabel="Hủy đơn"
      cancelLabel="Giữ đơn" onConfirm={cancel.mutate} onClose={onClose} loading={cancel.isPending} error={cancel.error} />
  );
}

const styles = StyleSheet.create({ header: { gap: 6 } });
