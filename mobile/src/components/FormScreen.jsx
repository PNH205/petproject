import { useRef } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useHeaderHeight } from '@react-navigation/elements';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';

const SPACE_ABOVE_INPUT = 80; // Đủ chỗ cho nhãn và một phần ô phía trên.

// Khung cho màn hình nhập liệu: vùng cuộn co lại khi bàn phím mở và cuộn tới ô đang nhập.
export default function FormScreen({ children }) {
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef(null);
  const contentRef = useRef(null);

  function showFocusedInput() {
    const input = TextInput.State.currentlyFocusedInput();
    if (!input || !contentRef.current) return;
    input.measureLayout(contentRef.current, (x, y) => {
      scrollRef.current?.scrollTo({ y: Math.max(0, y - SPACE_ABOVE_INPUT) });
    });
  }

  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={headerHeight} style={styles.screen}>
      <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" onLayout={showFocusedInput}>
        <View ref={contentRef} style={[styles.content, { paddingBottom: 24 + insets.bottom }]}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { padding: 20, gap: 16 },
});
