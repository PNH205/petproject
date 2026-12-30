import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Text } from 'react-native';
import { BOOKINGS_KEY } from '../api/bookings';
import { useSetRevision } from '../api/photos';
import AlbumStep from '../components/AlbumStep';
import Button from '../components/Button';
import Choices from '../components/Choices';
import { PromptDialog } from '../components/Dialog';
import PhotoPager from '../components/PhotoPager';
import { useToast } from '../components/Toast';
import { text } from '../theme';

const VERSIONS = { final: 'Đã chỉnh', draft: 'Bản gốc' };

export default function AlbumPhotoScreen({ route }) {
  const { id, photoId } = route.params;
  return (
    <AlbumStep id={id} status="reviewing">
      {({ booking, photos }) => (
        <Photos id={id} photos={photos.filter((photo) => photo.selected)} photoId={photoId}
          canFlag={booking.review.remainingRevisions > 0} />
      )}
    </AlbumStep>
  );
}

function Photos({ id, photos, photoId, canFlag }) {
  const [version, setVersion] = useState('final');
  const [flagging, setFlagging] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const setRevision = useSetRevision(id);
  const queryClient = useQueryClient();
  const toast = useToast();

  async function save(photo, revision) {
    setSaving(true);
    setError(null);
    try {
      await setRevision(photo, revision);
      setFlagging(null);
    } catch (err) {
      if (err.status === 409) queryClient.invalidateQueries({ queryKey: BOOKINGS_KEY });
      if (revision.requested) setError(err);
      else toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  function openFlag(photo) {
    setError(null);
    setFlagging(photo);
  }

  return (
    <>
      <PhotoPager photos={photos} initialId={photoId} imageOf={(photo) => (photo[version] ?? photo.draft).largeUrl}>
        {(photo) => (
          <>
            <Choices label="Phiên bản" options={VERSIONS} value={version} onChange={setVersion} />
            {photo.selectionNote ? <Text style={text.soft}>{`Bạn đã yêu cầu: ${photo.selectionNote}`}</Text> : null}
            {photo.revision.requested && <Text style={text.body}>{`Cần sửa: ${photo.revision.note}`}</Text>}
            {canFlag && (
              <Button variant="secondary" onPress={() => openFlag(photo)}>
                {photo.revision.requested ? 'Sửa nội dung cần sửa' : 'Đánh dấu cần sửa'}
              </Button>
            )}
            {photo.revision.requested && (
              <Button variant="link" loading={saving && !flagging} onPress={() => save(photo, { requested: false })}>Bỏ đánh dấu</Button>
            )}
          </>
        )}
      </PhotoPager>
      {flagging && (
        <PromptDialog title="Ảnh này cần sửa gì?" label="Nội dung cần sửa" initial={flagging.revision.note} confirmLabel="Đánh dấu"
          onConfirm={(note) => save(flagging, { requested: true, note })} onClose={() => setFlagging(null)} loading={saving} error={error} />
      )}
    </>
  );
}
