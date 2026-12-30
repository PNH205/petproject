import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useRef, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';

// Kéo để làm mới; chỉ quay khi người dùng tự kéo, không quay khi tải ngầm.
export function useRefreshControl(refetch) {
  const [refreshing, setRefreshing] = useState(false);
  async function onRefresh() {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }
  return <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />;
}

// Quay lại màn hình còn mở sẵn thì tải lại; lần mở đầu truy vấn đã tự tải.
export function useRefetchOnReturn(refetch) {
  const opened = useRef(false);
  useFocusEffect(useCallback(() => {
    if (opened.current) refetch();
    opened.current = true;
  }, [refetch]));
}

// Thanh cố định cuối màn hình, chừa chỗ cho thanh điều hướng của Android.
export function Footer({ children }) {
  const insets = useSafeAreaInsets();
  return <View style={[styles.footer, { paddingBottom: 12 + insets.bottom }]}>{children}</View>;
}

// Màn hình cuộn có kéo để làm mới. footer là phần đặt trong thanh cuối.
export default function Page({ refetch, footer, children }) {
  const insets = useSafeAreaInsets();
  const refreshControl = useRefreshControl(refetch);
  return (
    <View style={styles.screen}>
      <ScrollView refreshControl={refreshControl}
        contentContainerStyle={[styles.content, { paddingBottom: 24 + (footer ? 0 : insets.bottom) }]}>
        {children}
      </ScrollView>
      {footer && <Footer>{footer}</Footer>}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { padding: 16, gap: 14 },
  footer: { paddingHorizontal: 16, paddingTop: 12, gap: 10, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.surface },
});
