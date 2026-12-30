import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { memo, useCallback, useRef } from 'react';
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { colors, text } from '../theme';
import { useRefreshControl } from './Page';
import { MessageState } from './States';

const COLUMNS = 3;
const GAP = 3;
const PAGE_SIZE = 30;

/**
 * Lưới ba cột. imageOf(photo) là URL ảnh thu nhỏ; markOf(photo) là nhãn ngắn trên ảnh hoặc null.
 * onToggle: hiện nút tròn để chọn ngay trên lưới.
 */
export default function PhotoGrid({ photos, imageOf, markOf, onOpen, onToggle, refetch, header, emptyText }) {
  const { width } = useWindowDimensions();
  const size = Math.floor((width - GAP * (COLUMNS - 1)) / COLUMNS);
  const refreshControl = useRefreshControl(refetch);
  // Giữ nguyên hàm truyền xuống từng ô để chạm một ảnh không vẽ lại cả lưới.
  const handlers = useRef({});
  handlers.current = { onOpen, onToggle };
  const open = useCallback((photo) => handlers.current.onOpen(photo), []);
  const toggle = useCallback((photo) => handlers.current.onToggle(photo), []);

  return (
    <FlatList
      data={photos}
      numColumns={COLUMNS}
      keyExtractor={(photo) => photo._id}
      initialNumToRender={PAGE_SIZE / COLUMNS}
      refreshControl={refreshControl}
      ListHeaderComponent={header}
      ListEmptyComponent={<MessageState title={emptyText} />}
      contentContainerStyle={styles.list}
      columnWrapperStyle={styles.row}
      renderItem={({ item }) => (
        <Tile photo={item} size={size} url={imageOf(item)} mark={markOf?.(item)} onOpen={open} onToggle={onToggle && toggle} />
      )}
    />
  );
}

const Tile = memo(function Tile({ photo, size, url, mark, onOpen, onToggle }) {
  return (
    <View style={{ width: size, height: size }}>
      <Pressable accessibilityRole="imagebutton" accessibilityLabel={`Xem ảnh ${photo.fileName}`} onPress={() => onOpen(photo)} style={styles.fill}>
        <Image source={url} recyclingKey={photo._id} contentFit="cover" style={styles.image} />
      </Pressable>
      {mark && <Text style={styles.mark} pointerEvents="none">{mark}</Text>}
      {onToggle && (
        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: photo.selected }} accessibilityLabel={`Chọn ảnh ${photo.fileName}`}
          onPress={() => onToggle(photo)} style={styles.toggle}>
          <View style={[styles.circle, photo.selected && styles.checked]}>
            {photo.selected && <Ionicons name="checkmark" size={18} color={colors.ink} />}
          </View>
        </Pressable>
      )}
    </View>
  );
}, (a, b) => a.photo === b.photo && a.size === b.size && a.url === b.url && a.mark === b.mark);

const styles = StyleSheet.create({
  list: { flexGrow: 1, gap: GAP },
  row: { gap: GAP },
  fill: { flex: 1 },
  image: { flex: 1, backgroundColor: colors.line },
  toggle: { position: 'absolute', top: 0, right: 0, width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  circle: {
    width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: colors.surface, backgroundColor: 'rgba(28, 36, 35, 0.45)',
  },
  checked: { backgroundColor: colors.amber },
  mark: {
    ...text.soft, position: 'absolute', left: 4, bottom: 4, paddingHorizontal: 6, borderRadius: 4, overflow: 'hidden',
    fontSize: 12, lineHeight: 18, color: colors.surface, backgroundColor: 'rgba(28, 36, 35, 0.8)',
  },
});
