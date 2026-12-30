import { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useBookings } from '../api/bookings';
import SignedIn from '../auth/SignedIn';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import Choices from '../components/Choices';
import { useRefetchOnReturn, useRefreshControl } from '../components/Page';
import { MessageState, QueryState } from '../components/States';
import { text } from '../theme';
import { formatDate, formatRange } from '../utils/format';
import { SLOT_LABEL } from '../utils/labels';

const GROUPS = { active: 'Đang xử lý', ended: 'Đã kết thúc' };
const ENDED = ['delivered', 'rejected', 'cancelled'];
const groupOf = ({ status }) => (ENDED.includes(status) ? 'ended' : 'active');

export default function BookingsScreen(props) {
  return (
    <SignedIn prompt="Đăng nhập để theo dõi các đơn đặt lịch của bạn.">
      <BookingList {...props} />
    </SignedIn>
  );
}

function BookingList({ navigation }) {
  const [group, setGroup] = useState('active');
  const query = useBookings();
  const refreshControl = useRefreshControl(query.refetch);
  useRefetchOnReturn(query.refetch);

  const noBookings = (
    <MessageState title="Bạn chưa có đơn nào" message="Chọn một gói chụp để gửi yêu cầu đầu tiên.">
      <Button onPress={() => navigation.navigate('Home')}>Xem gói chụp</Button>
    </MessageState>
  );

  return (
    <QueryState query={query} empty={noBookings}>
      {({ data }) => (
        <View style={styles.screen}>
          <View><Choices scroll label="Nhóm đơn" options={GROUPS} value={group} onChange={setGroup} /></View>
          <FlatList
            data={data.filter((booking) => groupOf(booking) === group)}
            keyExtractor={(booking) => booking._id}
            refreshControl={refreshControl}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => (
              <BookingCard booking={item} onPress={() => navigation.navigate('Booking', { id: item._id })} />
            )}
            ListEmptyComponent={<MessageState title="Không có đơn trong nhóm này" />}
          />
        </View>
      )}
    </QueryState>
  );
}

function BookingCard({ booking, onPress }) {
  const { code, status, packageSnapshot, startAt, endAt, preferredDate, preferredSlot } = booking;
  return (
    <Card onPress={onPress}>
      <Badge status={status} />
      <Text style={text.heading}>{packageSnapshot.name}</Text>
      <Text style={text.body}>
        {startAt ? formatRange(startAt, endAt) : `Mong muốn ${formatDate(preferredDate)}, buổi ${SLOT_LABEL[preferredSlot].toLowerCase()}`}
      </Text>
      <Text style={text.soft}>{code}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { flexGrow: 1, padding: 16, paddingTop: 4, gap: 12 },
});
