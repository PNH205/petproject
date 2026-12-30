import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FlatList } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, text } from '../theme';
import ZoomableImage from './ZoomableImage';

/**
 * Xem ảnh lớn, vuốt ngang để chuyển ảnh. imageOf(photo) là URL ảnh lớn.
 * children là hàm nhận ảnh đang xem, vẽ các nút bên dưới.
 */
export default function PhotoPager({ photos, initialId, imageOf, children }) {
  // Giữ nguyên thứ tự lúc mở, để bỏ chọn trong bộ lọc "Đã chọn" không làm mất ảnh đang xem.
  const [ids] = useState(() => photos.map((photo) => photo._id));
  const [index, setIndex] = useState(() => Math.max(0, ids.indexOf(initialId)));
  const [size, setSize] = useState(null);
  const [zoomed, setZoomed] = useState(false);
  const insets = useSafeAreaInsets();
  const widthRef = useRef(0);

  const byId = new Map(photos.map((photo) => [photo._id, photo]));
  const items = ids.filter((id) => byId.has(id));
  const current = byId.get(items[Math.min(index, items.length - 1)]);
  if (!current) return null;

  function measure({ nativeEvent: { layout } }) {
    widthRef.current = layout.width;
    setSize({ width: Math.round(layout.width), height: Math.round(layout.height) });
  }

  return (
    <View style={styles.screen}>
      <View style={styles.photos} onLayout={measure}>
        {size && (
          <FlatList
            key={size.width}
            data={items}
            extraData={photos}
            horizontal
            pagingEnabled
            scrollEnabled={!zoomed}
            showsHorizontalScrollIndicator={false}
            keyExtractor={(id) => id}
            initialScrollIndex={Math.min(index, items.length - 1)}
            getItemLayout={(_, i) => ({ length: size.width, offset: size.width * i, index: i })}
            initialNumToRender={1}
            maxToRenderPerBatch={2}
            windowSize={3}
            onScroll={({ nativeEvent }) => setIndex(Math.round(nativeEvent.contentOffset.x / widthRef.current))}
            scrollEventThrottle={64}
            renderItem={({ item }) => (
              <ZoomableImage {...size} url={imageOf(byId.get(item))} label={byId.get(item).fileName} onZoomChange={setZoomed} />
            )}
          />
        )}
      </View>
      <View style={[styles.panel, { paddingBottom: 12 + insets.bottom }]}>
        <Text style={text.soft} numberOfLines={1}>{`${index + 1}/${items.length}  ${current.fileName}`}</Text>
        {children(current)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#101514' },
  photos: { flex: 1 },
  panel: { paddingHorizontal: 16, paddingTop: 12, gap: 10, backgroundColor: colors.surface },
});
