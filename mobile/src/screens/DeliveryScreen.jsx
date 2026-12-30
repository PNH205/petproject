import { StyleSheet, Text, View } from 'react-native';
import AlbumStep from '../components/AlbumStep';
import Button from '../components/Button';
import Notice from '../components/Notice';
import { Footer } from '../components/Page';
import PermissionDialog from '../components/PermissionDialog';
import PhotoGrid from '../components/PhotoGrid';
import { text } from '../theme';
import useDownloads from '../utils/useDownloads';

export default function DeliveryScreen({ route, navigation }) {
  const { id } = route.params;
  return (
    <AlbumStep id={id} status="delivered">
      {({ photos, refetch }) => (
        <Delivery photos={photos.filter((photo) => photo.final)} refetch={refetch}
          onOpen={(photo) => navigation.navigate('DeliveryPhoto', { id, photoId: photo._id })} />
      )}
    </AlbumStep>
  );
}

function Delivery({ photos, refetch, onOpen }) {
  const downloads = useDownloads();
  const { progress, result } = downloads;
  const pending = result ? [...result.failed, ...result.skipped] : [];

  return (
    <View style={styles.screen}>
      <View style={styles.screen}>
        <PhotoGrid photos={photos} imageOf={(photo) => photo.final.thumbUrl} onOpen={onOpen} refetch={refetch} emptyText="Album chưa có ảnh" />
      </View>
      <Footer>
        {progress ? (
          <>
            <Text accessibilityLiveRegion="polite" style={text.heading}>{`Đang lưu ảnh ${progress.done + 1}/${progress.total}`}</Text>
            <Text style={text.soft}>Giữ màn hình này mở cho đến khi xong.</Text>
            <Button variant="secondary" onPress={downloads.stop}>Dừng</Button>
          </>
        ) : (
          <>
            {result && (
              <Notice tone={result.failed.length > 0 ? 'error' : 'info'}>
                {[
                  `Đã lưu ${result.saved} ảnh vào album Photo Studio.`,
                  result.failed.length > 0 && `${result.failed.length} ảnh chưa lưu được.`,
                  result.skipped.length > 0 && `Còn ${result.skipped.length} ảnh chưa tải.`,
                ].filter(Boolean).join(' ')}
              </Notice>
            )}
            {pending.length > 0 && <Button onPress={() => downloads.start(pending)}>{`Tải tiếp ${pending.length} ảnh`}</Button>}
            <Button variant={pending.length > 0 ? 'secondary' : 'primary'} disabled={photos.length === 0} onPress={() => downloads.start(photos)}>
              {`Tải tất cả ${photos.length} ảnh`}
            </Button>
          </>
        )}
      </Footer>
      {downloads.denied && <PermissionDialog onClose={downloads.closeDenied} />}
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1 } });
