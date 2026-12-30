import * as MediaLibrary from 'expo-media-library';
import { Linking } from 'react-native';

const ALBUM = 'Photo Studio';

// Chỉ xin quyền ghi. Từ Android 13 ứng dụng được tự thêm ảnh của mình nên hệ thống không hỏi.
export async function askToSave() {
  return (await MediaLibrary.requestPermissionsAsync(true, [])).granted;
}

// Thêm một file trên máy vào album riêng của ứng dụng; album có sẵn thì ảnh được thêm vào album đó.
export const saveToAlbum = (uri) => MediaLibrary.Album.create(ALBUM, [uri]);

export const openSettings = () => Linking.openSettings();
