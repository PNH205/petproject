import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { useBookingAction } from '../api/bookings';
import { api } from '../api/client';
import { hasUnsavedSelections } from '../api/photos';
import AlbumStep from '../components/AlbumStep';
import Button from '../components/Button';
import Card, { Fact } from '../components/Card';
import Notice from '../components/Notice';
import Page from '../components/Page';
import { colors, text } from '../theme';
import { formatMoney } from '../utils/format';

export default function SelectionReviewScreen({ route, navigation }) {
  const { id } = route.params;
  const submit = useBookingAction({
    mutationFn: () => api.post(`/bookings/${id}/submit-selection`),
    success: 'Đã gửi danh sách ảnh',
    onDone: () => navigation.popTo('Booking', { id }),
  });
  return (
    <AlbumStep id={id} status="selecting">
      {(props) => <Review {...props} submit={submit} />}
    </AlbumStep>
  );
}

function Review({ booking, photos, isFetching, refetch, submit }) {
  const { selectedCount, includedPhotos, extraPhotoCount, extraAmount } = booking.selection;
  const selected = photos.filter((photo) => photo.selected);
  // Số liệu của backend chỉ khớp khi mọi lựa chọn đã lưu và đơn đã tải lại.
  const settling = hasUnsavedSelections() || isFetching;

  return (
    <Page refetch={refetch} footer={(
      <Button onPress={() => submit.mutate()} loading={submit.isPending || settling} disabled={selectedCount === 0}>
        {selectedCount === 0 ? 'Chưa chọn ảnh nào' : `Gửi ${selectedCount} ảnh`}
      </Button>
    )}>
      {submit.error && <Notice tone="error">{submit.error.message}</Notice>}
      <Card>
        <Fact label="Đã chọn" value={`${selectedCount} ảnh`} strong />
        <Fact label="Đi kèm gói" value={`${includedPhotos} ảnh`} />
        <Fact label="Ảnh thêm" value={`${extraPhotoCount} ảnh`} />
        <Fact label="Phí thêm" value={formatMoney(extraAmount)} strong />
      </Card>
      {selectedCount < includedPhotos && (
        <Notice>{`Bạn còn được chọn thêm ${includedPhotos - selectedCount} ảnh trong gói. Chọn ít hơn không được giảm giá.`}</Notice>
      )}
      <Notice>Sau khi gửi, bạn không tự sửa danh sách được nữa. Muốn thay đổi thì cần liên hệ studio.</Notice>
      {selected.map((photo) => (
        <View key={photo._id} style={styles.photo}>
          <Image source={photo.draft.thumbUrl} contentFit="cover" style={styles.thumb} accessibilityLabel={photo.fileName} />
          <View style={styles.info}>
            <Text style={text.label} numberOfLines={1}>{photo.fileName}</Text>
            <Text style={text.soft}>{photo.selectionNote || 'Không có ghi chú'}</Text>
          </View>
        </View>
      ))}
    </Page>
  );
}

const styles = StyleSheet.create({
  photo: { flexDirection: 'row', gap: 12 },
  thumb: { width: 72, height: 72, borderRadius: 4, backgroundColor: colors.line },
  info: { flex: 1, gap: 2 },
});
