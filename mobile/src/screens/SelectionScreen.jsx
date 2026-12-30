import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSaveSelection } from '../api/photos';
import AlbumStep from '../components/AlbumStep';
import Button from '../components/Button';
import Choices from '../components/Choices';
import { Footer } from '../components/Page';
import PhotoGrid from '../components/PhotoGrid';
import { useToast } from '../components/Toast';
import { text } from '../theme';
import { formatMoney } from '../utils/format';

export default function SelectionScreen({ route, navigation }) {
  const { id } = route.params;
  return (
    <AlbumStep id={id} status="selecting">
      {(props) => <Selection {...props} navigation={navigation} />}
    </AlbumStep>
  );
}

function Selection({ booking, photos, refetch, navigation }) {
  const [filter, setFilter] = useState('all');
  const toast = useToast();
  const save = useSaveSelection(booking._id, (error) => toast(error.message, 'error'));
  const selected = photos.filter((photo) => photo.selected);
  const { includedPhotos, extraPhotoPrice } = booking.packageSnapshot;
  // Tính tại chỗ để đổi ngay khi chạm; màn hình xem lại dùng số của backend.
  const extraCount = Math.max(0, selected.length - includedPhotos);

  return (
    <View style={styles.screen}>
      <View>
        <Choices scroll label="Lọc ảnh" value={filter} onChange={setFilter}
          options={{ all: `Tất cả (${photos.length})`, selected: `Đã chọn (${selected.length})` }} />
      </View>
      <View style={styles.screen}>
        <PhotoGrid
          photos={filter === 'all' ? photos : selected}
          imageOf={(photo) => photo.draft.thumbUrl}
          markOf={(photo) => (photo.selectionNote ? 'Có ghi chú' : null)}
          onOpen={(photo) => navigation.navigate('SelectionPhoto', { id: booking._id, photoId: photo._id, filter })}
          onToggle={(photo) => save(photo, { selected: !photo.selected })}
          refetch={refetch}
          emptyText="Bạn chưa chọn ảnh nào"
        />
      </View>
      <Footer>
        <Text style={text.heading}>{`Đã chọn ${selected.length}/${includedPhotos} ảnh đi kèm`}</Text>
        <Text style={text.body}>
          {extraCount > 0 ? `Thêm ${extraCount} ảnh, phí ${formatMoney(extraCount * extraPhotoPrice)}` : 'Chưa phát sinh phí'}
        </Text>
        <Button disabled={selected.length === 0} onPress={() => navigation.navigate('SelectionReview', { id: booking._id })}>
          Xem lại và gửi
        </Button>
      </Footer>
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1 } });
