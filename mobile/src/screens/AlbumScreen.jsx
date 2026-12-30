import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useBookingAction } from '../api/bookings';
import { api } from '../api/client';
import AlbumStep from '../components/AlbumStep';
import Button from '../components/Button';
import ContactStudio from '../components/ContactStudio';
import Dialog from '../components/Dialog';
import { Footer } from '../components/Page';
import PhotoGrid from '../components/PhotoGrid';
import { text } from '../theme';

export default function AlbumScreen({ route, navigation }) {
  const { id } = route.params;
  return (
    <AlbumStep id={id} status="reviewing">
      {(props) => <Album {...props} navigation={navigation} />}
    </AlbumStep>
  );
}

function Album({ booking, photos, refetch, navigation }) {
  const id = booking._id;
  const [dialog, setDialog] = useState(null);
  const album = photos.filter((photo) => photo.selected);
  const flaggedCount = album.filter((photo) => photo.revision.requested).length;
  const { remainingRevisions } = booking.review;
  const backToBooking = () => navigation.popTo('Booking', { id });

  const revise = useBookingAction({
    mutationFn: () => api.post(`/bookings/${id}/request-revision`),
    success: 'Đã gửi yêu cầu sửa', onDone: backToBooking,
  });
  const approve = useBookingAction({
    mutationFn: () => api.post(`/bookings/${id}/approve`),
    success: 'Đã xác nhận album', onDone: backToBooking,
  });

  return (
    <View style={styles.screen}>
      <View style={styles.screen}>
        <PhotoGrid
          photos={album}
          imageOf={(photo) => photo.final?.thumbUrl}
          markOf={(photo) => (photo.revision.requested ? 'Cần sửa' : null)}
          onOpen={(photo) => navigation.navigate('AlbumPhoto', { id, photoId: photo._id })}
          refetch={refetch}
          emptyText="Album chưa có ảnh"
          header={<Text style={[text.body, styles.intro]}>Chạm vào ảnh để xem lớn, so sánh với bản gốc và đánh dấu ảnh cần sửa.</Text>}
        />
      </View>
      <Footer>
        {remainingRevisions > 0
          ? <Text style={text.body}>{`Còn ${remainingRevisions} lượt yêu cầu sửa`}</Text>
          : (
            <>
              <Text style={text.body}>Bạn đã dùng hết lượt yêu cầu sửa. Cần sửa thêm thì liên hệ studio.</Text>
              <ContactStudio />
            </>
          )}
        {flaggedCount > 0 && remainingRevisions > 0 && (
          <Button onPress={() => setDialog('revise')}>{`Gửi yêu cầu sửa ${flaggedCount} ảnh`}</Button>
        )}
        {flaggedCount > 0 && <Text style={text.soft}>Muốn xác nhận album thì bỏ đánh dấu các ảnh cần sửa trước.</Text>}
        <Button variant={flaggedCount > 0 ? 'secondary' : 'primary'} disabled={flaggedCount > 0} onPress={() => setDialog('approve')}>
          Xác nhận album
        </Button>
      </Footer>
      {dialog === 'revise' && (
        <Dialog title={`Yêu cầu sửa ${flaggedCount} ảnh?`} confirmLabel="Gửi yêu cầu" onConfirm={() => revise.mutate()}
          message={`Lần gửi này dùng một lượt sửa, sau đó bạn còn ${remainingRevisions - 1} lượt. Hãy đánh dấu đủ các ảnh cần sửa trước khi gửi.`}
          onClose={() => setDialog(null)} loading={revise.isPending} error={revise.error} />
      )}
      {dialog === 'approve' && (
        <Dialog title="Xác nhận album?" confirmLabel="Xác nhận" onConfirm={() => approve.mutate()}
          message="Sau khi xác nhận, bạn không yêu cầu sửa ảnh được nữa. Studio sẽ bàn giao ảnh khi đã nhận đủ tiền."
          onClose={() => setDialog(null)} loading={approve.isPending} error={approve.error} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1 }, intro: { padding: 16 } });
