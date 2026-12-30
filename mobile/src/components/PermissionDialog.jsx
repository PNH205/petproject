import { openSettings } from '../utils/gallery';
import Dialog from './Dialog';

export default function PermissionDialog({ onClose }) {
  return (
    <Dialog title="Chưa lưu được ảnh" confirmLabel="Mở cài đặt" onClose={onClose}
      message="Ứng dụng cần quyền lưu ảnh vào thư viện của điện thoại. Bạn có thể cấp quyền trong phần cài đặt ứng dụng."
      onConfirm={() => { onClose(); openSettings(); }} />
  );
}
