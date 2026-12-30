import { File, Paths } from 'expo-file-system';
import { useEffect, useRef, useState } from 'react';
import { api } from '../api/client';
import { askToSave, saveToAlbum } from './gallery';

// Tên file trong máy: tên gốc, đổi đuôi theo định dạng của bản hoàn thiện.
const localName = (fileName, format) =>
  `${fileName.replace(/\.[^.]*$/, '').replace(/[^\p{L}\p{N} ._-]/gu, '_').slice(0, 100) || 'anh'}.${format}`;

async function download(photo) {
  // URL chỉ sống 5 phút nên xin ngay trước khi tải.
  const { data: { url, format } } = await api.get(`/photos/${photo._id}/download`, { params: { type: 'final' } });
  const file = new File(Paths.cache, localName(photo.fileName, format));
  try {
    await File.downloadFileAsync(url, file, { idempotent: true });
    await saveToAlbum(file.uri);
  } finally {
    if (file.exists) file.delete();
  }
}

/**
 * Tải lần lượt từng ảnh vào thư viện. Ảnh lỗi được bỏ qua và nằm trong `failed` để thử lại.
 * progress là { done, total } khi đang tải; result là { saved, failed } sau khi xong; denied khi chưa có quyền lưu ảnh.
 */
export default function useDownloads() {
  const [progress, setProgress] = useState(null);
  const [result, setResult] = useState(null);
  const [denied, setDenied] = useState(false);
  const stopped = useRef(false);
  const running = useRef(false);

  // Rời màn hình thì dừng sau ảnh đang tải.
  useEffect(() => {
    stopped.current = false;
    return () => { stopped.current = true; };
  }, []);

  async function start(photos) {
    if (running.current) return;
    running.current = true;
    stopped.current = false;
    setResult(null);
    try {
      if (!(await askToSave())) {
        setDenied(true);
        return;
      }
      const failed = [];
      let done = 0;
      for (const photo of photos) {
        if (stopped.current) break;
        setProgress({ done, total: photos.length });
        try {
          await download(photo);
        } catch (error) {
          console.warn('Không lưu được ảnh:', photo._id, error.message);
          failed.push(photo);
        }
        done += 1;
      }
      setResult({ saved: done - failed.length, failed, skipped: photos.slice(done) });
    } catch (error) {
      console.warn('Không xin được quyền lưu ảnh:', error.message);
      setDenied(true);
    } finally {
      running.current = false;
      setProgress(null);
    }
  }

  return {
    start, progress, result, denied,
    stop: () => { stopped.current = true; },
    closeDenied: () => setDenied(false),
  };
}
