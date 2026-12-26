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

const styles = StyleSheet.create({
  state: { flex: 1, padding: 24, alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: colors.paper },
  centered: { textAlign: 'center' },
  actions: { marginTop: 10, gap: 10, alignSelf: 'stretch' },
});
