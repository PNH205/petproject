import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { colors, text } from '../theme';

// Ảnh giới thiệu gói; gói chưa có ảnh thì hiện khung trống.
export default function CoverImage({ image }) {
  if (!image?.url) {
    return <View style={[styles.cover, styles.missing]}><Text style={text.soft}>Chưa có ảnh giới thiệu</Text></View>;
  }
  return <Image source={image.url} contentFit="cover" style={styles.cover} />;
}

const styles = StyleSheet.create({
  cover: { width: '100%', aspectRatio: 16 / 9, backgroundColor: colors.line },
  missing: { alignItems: 'center', justifyContent: 'center' },
});
