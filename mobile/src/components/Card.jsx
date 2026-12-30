import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, text } from '../theme';

// Khung nội dung; có onPress thì cả khung bấm được.
export default function Card({ title, onPress, children, style }) {
  const content = (
    <>
      {title && <Text accessibilityRole="header" style={text.heading}>{title}</Text>}
      {children}
    </>
  );
  if (!onPress) return <View style={[styles.card, style]}>{content}</View>;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.card, style, pressed && styles.pressed]}>
      {content}
    </Pressable>
  );
}

// Một dòng nhãn và giá trị. children là nút đặt cuối dòng.
export function Fact({ label, value, strong, children }) {
  return (
    <View style={styles.fact}>
      <Text style={[text.soft, styles.factLabel]}>{label}</Text>
      <Text style={[text.body, styles.factValue, strong && styles.strong]} selectable>{value}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 10, borderWidth: 1, borderColor: colors.line, borderRadius: radius, backgroundColor: colors.surface },
  pressed: { backgroundColor: colors.paper },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  factLabel: { width: 104 },
  factValue: { flex: 1 },
  strong: { fontWeight: '700' },
});
