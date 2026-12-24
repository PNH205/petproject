import { useEffect } from 'react';
import { useBlocker } from 'react-router';
import ConfirmDialog from './ConfirmDialog';

// Hỏi lại khi người dùng rời trang lúc `active`: đóng tab, tải lại hoặc chuyển sang trang khác của website.
export default function LeaveGuard({ active, title, children }) {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => active && currentLocation.pathname !== nextLocation.pathname);

  useEffect(() => {
    if (!active) return undefined;
    const warn = (event) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [active]);

  // Việc đang làm xong trong lúc hộp thoại mở thì không còn gì để hỏi.
  useEffect(() => {
    if (!active && blocker.state === 'blocked') blocker.proceed();
  }, [active, blocker]);

  return (
    <ConfirmDialog open={blocker.state === 'blocked'} title={title} confirmLabel="Rời trang" danger
      onConfirm={() => blocker.proceed()} onClose={() => blocker.reset()}>
      {children}
    </ConfirmDialog>
  );
}
