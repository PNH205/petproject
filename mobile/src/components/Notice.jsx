import { StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '../theme';

// tone: info hoặc error.
export default function Notice({ tone = 'info', children }) {
  const isError = tone === 'error';
  return (
    <View
      accessibilityRole={isError ? 'alert' : undefined}
      accessibilityLiveRegion="polite"
      style={[styles.box, isError && styles.errorBox]}
    >
      <Text style={[styles.text, isError && styles.errorText]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { padding: 12, borderRadius: radius, backgroundColor: colors.noticeBackground },
  errorBox: { backgroundColor: colors.errorBackground },
  text: { fontSize: 15, lineHeight: 22, color: colors.noticeText },
  errorText: { color: colors.errorText },
});
