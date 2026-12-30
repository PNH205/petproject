import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, text } from '../theme';

// Nhóm nút chọn một. options: { giá trị: nhãn }. scroll: cuộn ngang, dùng cho thanh lọc.
export default function Choices({ label, options, value, onChange, error, scroll = false }) {
  const buttons = Object.entries(options).map(([key, name]) => {
    const selected = key === (value ?? '');
    return (
      <Pressable key={key} accessibilityRole="radio" accessibilityState={{ checked: selected }} onPress={() => onChange(key)}
        style={[styles.choice, selected && styles.selected]}>
        <Text style={[styles.name, selected && styles.selectedName]}>{name}</Text>
      </Pressable>
    );
  });
  return (
    <View style={styles.group} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {!scroll && <Text style={text.label}>{label}</Text>}
      {scroll ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrolling}>{buttons}</ScrollView>
      ) : (
        <View style={styles.wrapping}>{buttons}</View>
      )}
      {error && <Text style={text.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  wrapping: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  scrolling: { gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  choice: {
    minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 22,
    borderWidth: 1, borderColor: colors.controlLine, backgroundColor: colors.surface,
  },
  selected: { borderColor: colors.ink, backgroundColor: colors.ink },
  name: { fontSize: 15, color: colors.ink },
  selectedName: { color: colors.surface, fontWeight: '600' },
});
