import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors, text } from '../theme';
import Button from './Button';

export function Loading({ label = 'Đang tải' }) {
  return (
    <View style={styles.state}>
      <ActivityIndicator size="large" color={colors.ink} />
      <Text style={[text.soft, styles.centered]}>{label}</Text>
    </View>
  );
}

// children là phần đặt dưới lời giải thích, thường là nút.
export function MessageState({ title, message, children }) {
  return (
    <View style={styles.state}>
      <Text accessibilityRole="header" style={[text.heading, styles.centered]}>{title}</Text>
      {message && <Text style={[text.soft, styles.centered]}>{message}</Text>}
      {children && <View style={styles.actions}>{children}</View>}
    </View>
  );
}

// children là nút phụ, đặt dưới nút thử lại.
export function ErrorState({ error, onRetry, retrying, children }) {
  return (
    <MessageState title="Không tải được dữ liệu" message={error.message}>
      <Button onPress={() => onRetry()} loading={retrying}>Thử lại</Button>
      {children}
    </MessageState>
  );
}

// Chọn trạng thái theo kết quả của truy vấn: đang tải, lỗi, trống hoặc có dữ liệu.
// empty là phần hiện khi danh sách rỗng; children là hàm nhận dữ liệu.
export function QueryState({ query, empty = null, children }) {
  const { data, error, isFetching, refetch } = query;
  // Dữ liệu cũ không còn giá trị khi backend báo không tìm thấy.
  if (data && error?.status !== 404) return data.data.length === 0 ? empty : children(data);
  if (error) return <ErrorState error={error} onRetry={refetch} retrying={isFetching} />;
  return <Loading />;
}

const styles = StyleSheet.create({
  state: { flex: 1, padding: 24, alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: colors.paper },
  centered: { textAlign: 'center' },
  actions: { marginTop: 10, gap: 10, alignSelf: 'stretch' },
});
