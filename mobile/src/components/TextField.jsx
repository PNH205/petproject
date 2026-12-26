import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, radius } from '../theme';

// Ô nhập kèm nhãn và lỗi ngay bên dưới. password bật nút hiện/ẩn mật khẩu.
export default function TextField({ label, error, password = false, ref, ...inputProps }) {
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.box, focused && styles.boxFocused, error && styles.boxError]}>
        <TextInput
          ref={ref}
          accessibilityLabel={error ? `${label}, lỗi: ${error}` : label}
          style={styles.input}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          secureTextEntry={password && !visible}
          {...(password && { autoCapitalize: 'none', autoCorrect: false })}
          {...inputProps}
        />
        {password && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            onPress={() => setVisible(!visible)}
            style={styles.toggle}
          >
            <Text style={styles.toggleLabel}>{visible ? 'Ẩn' : 'Hiện'}</Text>
          </Pressable>
        )}
      </View>
      {error && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 15, fontWeight: '600', color: colors.ink },
  box: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: colors.controlLine,
    borderRadius: radius,
    backgroundColor: colors.surface,
  },
  boxFocused: { borderColor: colors.ink },
  boxError: { borderColor: colors.danger },
  input: { flex: 1, minHeight: 48, paddingHorizontal: 12, fontSize: 16, color: colors.ink },
  toggle: { minWidth: 56, alignItems: 'center', justifyContent: 'center' },
  toggleLabel: { fontSize: 15, fontWeight: '600', color: colors.inkSoft },
  error: { fontSize: 14, color: colors.danger },
});
