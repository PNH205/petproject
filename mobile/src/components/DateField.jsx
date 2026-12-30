import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, text } from '../theme';
import { formatDate, today } from '../utils/format';

// Bộ chọn ngày dùng lịch của máy, nên đổi qua lại theo năm, tháng, ngày; đặt giữa trưa để không lệch ngày.
const toPicker = (value) => {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
};
const fromPicker = (date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0')).join('-');

// value và onChange dùng dạng YYYY-MM-DD. Không cho chọn ngày đã qua.
export default function DateField({ label, value, onChange, error }) {
  const [calendarOpen, setCalendarOpen] = useState(false);
  const picker = {
    mode: 'date',
    value: toPicker(value || today()),
    minimumDate: toPicker(today()),
    onValueChange: (event, date) => onChange(fromPicker(date)),
  };

  function open() {
    Keyboard.dismiss();
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open(picker);
      return;
    }
    // iOS không có hộp chọn ngày, nên mở lịch ngay dưới ô và chọn sẵn hôm nay. Chỉ dùng khi chạy thử bằng Expo Go.
    if (!value) onChange(today());
    setCalendarOpen(!calendarOpen);
  }

  return (
    <View style={styles.field}>
      <Text style={text.label}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value ? formatDate(value) : 'chưa chọn'}`}
        onPress={open} style={[styles.input, error && styles.invalid]}>
        <Text style={value ? styles.value : styles.placeholder}>{value ? formatDate(value) : 'Chọn ngày'}</Text>
      </Pressable>
      {calendarOpen && <DateTimePicker {...picker} display="inline" locale="vi-VN" themeVariant="light" accentColor={colors.ink} />}
      {error && <Text style={text.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  input: {
    minHeight: 48, justifyContent: 'center', paddingHorizontal: 12,
    borderWidth: 1, borderColor: colors.controlLine, borderRadius: radius, backgroundColor: colors.surface,
  },
  invalid: { borderColor: colors.danger },
  value: { fontSize: 16, color: colors.ink },
  placeholder: { fontSize: 16, color: colors.inkSoft },
});
