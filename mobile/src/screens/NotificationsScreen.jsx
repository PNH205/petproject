import { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { NOTIFICATIONS_PAGE, useMarkAllRead, useMarkRead, useNotifications } from '../api/notifications';
import SignedIn from '../auth/SignedIn';
import Button from '../components/Button';
import Card from '../components/Card';
import { useRefetchOnReturn, useRefreshControl } from '../components/Page';
import { MessageState, QueryState } from '../components/States';
import { colors, text } from '../theme';
import { formatDateTime } from '../utils/format';

const MAX = 100; // Giới hạn của backend.

export default function NotificationsScreen(props) {
  return (
    <SignedIn prompt="Đăng nhập để nhận thông báo về đơn của bạn.">
      <NotificationList {...props} />
    </SignedIn>
  );
}

function NotificationList({ navigation }) {
  const [limit, setLimit] = useState(NOTIFICATIONS_PAGE);
  const query = useNotifications(limit);
  const markRead = useMarkRead();
  const markAllRead = useMarkAllRead();
  const refreshControl = useRefreshControl(query.refetch);
  useRefetchOnReturn(query.refetch);

  function open({ _id, bookingId, readAt }) {
    if (!readAt) markRead.mutate(_id);
    if (bookingId) navigation.navigate('Booking', { id: bookingId });
  }

  const empty = (
    <MessageState title="Chưa có thông báo" message="Khi đơn của bạn có thay đổi, thông báo sẽ hiện tại đây.">
      <Button variant="secondary" onPress={() => query.refetch()} loading={query.isFetching}>Tải lại</Button>
    </MessageState>
  );

  return (
    <QueryState query={query} empty={empty}>
      {({ data, meta }) => (
        <FlatList
          data={data}
          keyExtractor={(notification) => notification._id}
          refreshControl={refreshControl}
          contentContainerStyle={styles.list}
          ListHeaderComponent={meta.unread > 0 && (
            <Button variant="secondary" loading={markAllRead.isPending} onPress={() => markAllRead.mutate()}>
              Đánh dấu tất cả đã đọc
            </Button>
          )}
          renderItem={({ item }) => <NotificationCard notification={item} onPress={() => open(item)} />}
          ListFooterComponent={meta.total > data.length && limit < MAX && (
            <Button variant="secondary" loading={query.isFetching} onPress={() => setLimit(limit + NOTIFICATIONS_PAGE)}>
              Xem thêm
            </Button>
          )}
        />
      )}
    </QueryState>
  );
}

function NotificationCard({ notification, onPress }) {
  const { title, body, createdAt, readAt } = notification;
  return (
    <Card onPress={onPress} style={!readAt && styles.unread}>
      <View style={styles.head}>
        {!readAt && <View style={styles.dot} accessible accessibilityLabel="Chưa đọc" />}
        <Text style={[text.body, styles.title, !readAt && styles.titleUnread]}>{title}</Text>
      </View>
      <Text style={text.body}>{body}</Text>
      <Text style={text.soft}>{formatDateTime(createdAt)}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  list: { flexGrow: 1, padding: 16, gap: 12 },
  unread: { borderColor: colors.amber },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.amber },
  title: { flex: 1 },
  titleUnread: { fontWeight: '700' },
});
