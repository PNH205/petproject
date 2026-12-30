import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '../theme';

const VISIBLE_MS = 4000;
const ToastContext = createContext(null);

// toast(message, tone): tone là 'success' hoặc 'error'. Hộp thoại che mất thông báo này, nên lỗi trong hộp thoại hiện tại chỗ.
export const useToast = () => useContext(ToastContext);

export default function ToastProvider({ children }) {
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState(null);
  const toast = useCallback((message, tone = 'success') => setCurrent({ message, tone }), []);

  useEffect(() => {
    if (!current) return undefined;
    const timer = setTimeout(() => setCurrent(null), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [current]);

  return (
    <ToastContext value={toast}>
      {children}
      {current && (
        <Pressable
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
          onPress={() => setCurrent(null)}
          style={[styles.toast, { top: insets.top + 8 }, current.tone === 'error' && styles.error]}
        >
          <Text style={styles.text}>{current.message}</Text>
        </Pressable>
      )}
    </ToastContext>
  );
}

const styles = StyleSheet.create({
  toast: { position: 'absolute', left: 16, right: 16, padding: 14, borderRadius: radius, backgroundColor: '#1b5e34', elevation: 6 },
  error: { backgroundColor: colors.errorText },
  text: { color: colors.surface, fontSize: 15, lineHeight: 22 },
});
