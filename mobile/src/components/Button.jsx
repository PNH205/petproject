import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { colors, radius } from '../theme';

// variant: primary, secondary (viền) hoặc link (chỉ có chữ).
export default function Button({ children, onPress, variant = 'primary', loading = false, disabled = false }) {
  const color = variant === 'primary' ? colors.surface : colors.ink;
  const inactive = loading || disabled;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [styles.base, styles[variant], (pressed || inactive) && styles.dimmed]}
    >
      {loading && <ActivityIndicator color={color} />}
      <Text style={[styles.label, { color }, variant === 'link' && styles.linkLabel]}>{children}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    paddingHorizontal: 20,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: radius,
  },
  primary: { backgroundColor: colors.ink },
  secondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.controlLine },
  link: { paddingHorizontal: 8 },
  dimmed: { opacity: 0.6 },
  label: { fontSize: 16, fontWeight: '600', textAlign: 'center' },
  linkLabel: { textDecorationLine: 'underline' },
});
