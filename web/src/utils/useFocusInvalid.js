import { useEffect, useRef } from 'react';

// Gắn ref trả về vào khung chứa các ô nhập: mỗi khi có lỗi mới, con trỏ nhảy tới ô sai đầu tiên.
export function useFocusInvalid(error) {
  const ref = useRef(null);
  useEffect(() => {
    if (error) ref.current?.querySelector('[aria-invalid="true"]')?.focus();
  }, [error]);
  return ref;
}
