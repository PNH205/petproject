import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, radius, text } from '../theme';

// Ô nhập kèm nhãn và lỗi ngay bên dưới. password bật nút hiện/ẩn mật khẩu.
export default function TextField({ label, error, password = false, ref, multiline, ...inputProps }) {
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={text.label}>{label}</Text>
      <View style={[styles.box, focused && styles.boxFocused, error && styles.boxError]}>
        <TextInput
          ref={ref}
          accessibilityLabel={error ? `${label}, lỗi: ${error}` : label}
          multiline={multiline}
          style={[styles.input, multiline && styles.multiline]}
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
      {error && <Text style={text.error} accessibilityLiveRegion="polite">{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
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
  multiline: { minHeight: 96, paddingVertical: 12, textAlignVertical: 'top' },
  toggle: { minWidth: 56, alignItems: 'center', justifyContent: 'center' },
  toggleLabel: { fontSize: 15, fontWeight: '600', color: colors.inkSoft },
});
