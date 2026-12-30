import { useState } from 'react';
import { Text } from 'react-native';
import { useSaveSelection } from '../api/photos';
import AlbumStep from '../components/AlbumStep';
import Button from '../components/Button';
import { PromptDialog } from '../components/Dialog';
import PhotoPager from '../components/PhotoPager';
import { useToast } from '../components/Toast';
import { text } from '../theme';

export default function SelectionPhotoScreen({ route }) {
  const { id, photoId, filter } = route.params;
  return (
    <AlbumStep id={id} status="selecting">
      {({ photos }) => <Photos id={id} photos={photos} photoId={photoId} onlySelected={filter === 'selected'} />}
    </AlbumStep>
  );
}

function Photos({ id, photos, photoId, onlySelected }) {
  const [noting, setNoting] = useState(null);
  const [opened] = useState(() => new Set(photos.filter((photo) => !onlySelected || photo.selected).map((photo) => photo._id)));
  const toast = useToast();
  const save = useSaveSelection(id, (error) => toast(error.message, 'error'));

  return (
    <>
      <PhotoPager photos={photos.filter((photo) => opened.has(photo._id))} initialId={photoId} imageOf={(photo) => photo.draft.largeUrl}>
        {(photo) => (
          <>
            {photo.selectionNote ? <Text style={text.body}>{`Ghi chú: ${photo.selectionNote}`}</Text> : null}
            <Button variant={photo.selected ? 'secondary' : 'primary'} onPress={() => save(photo, { selected: !photo.selected })}>
              {photo.selected ? 'Bỏ chọn' : 'Chọn ảnh này'}
            </Button>
            <Button variant="link" onPress={() => setNoting(photo)}>
              {photo.selectionNote ? 'Sửa ghi chú' : 'Thêm ghi chú chỉnh sửa'}
            </Button>
          </>
        )}
      </PhotoPager>
      {noting && (
        <PromptDialog title="Ghi chú chỉnh sửa" label="Bạn muốn chỉnh gì ở ảnh này?" initial={noting.selectionNote} required={false}
          message={noting.selected ? undefined : 'Ảnh này sẽ được chọn khi bạn lưu ghi chú.'} confirmLabel="Lưu ghi chú"
          onClose={() => setNoting(null)}
          onConfirm={(note) => {
            save(noting, { selected: true, selectionNote: note });
            setNoting(null);
          }} />
      )}
    </>
  );
}
