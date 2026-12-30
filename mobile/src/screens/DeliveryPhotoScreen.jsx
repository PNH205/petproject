import { Text } from 'react-native';
import AlbumStep from '../components/AlbumStep';
import Button from '../components/Button';
import PermissionDialog from '../components/PermissionDialog';
import PhotoPager from '../components/PhotoPager';
import { text } from '../theme';
import useDownloads from '../utils/useDownloads';

export default function DeliveryPhotoScreen({ route }) {
  const { id, photoId } = route.params;
  const { start, progress, result, denied, closeDenied } = useDownloads();
  return (
    <AlbumStep id={id} status="delivered">
      {({ photos }) => (
        <>
          <PhotoPager photos={photos.filter((photo) => photo.final)} initialId={photoId} imageOf={(photo) => photo.final.largeUrl}>
            {(photo) => (
              <>
                {result && (
                  <Text accessibilityLiveRegion="polite" style={result.saved ? text.soft : text.error}>
                    {result.saved ? 'Đã lưu ảnh vào album Photo Studio' : 'Không lưu được ảnh, vui lòng thử lại'}
                  </Text>
                )}
                <Text style={text.soft}>Ảnh tải về là bản đầy đủ, không có dấu mờ.</Text>
                <Button onPress={() => start([photo])} loading={Boolean(progress)}>Tải ảnh này</Button>
              </>
            )}
          </PhotoPager>
          {denied && <PermissionDialog onClose={closeDenied} />}
        </>
      )}
    </AlbumStep>
  );
}
