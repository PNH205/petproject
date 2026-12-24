const KEY = 'photo-studio.token';

// endedBy: null, 'logout' hoặc 'expired'; trang đăng nhập dựa vào đây để báo hết phiên.
let session = { token: localStorage.getItem(KEY), endedBy: null };
const listeners = new Set();

function update(next) {
  session = next;
  listeners.forEach((listener) => listener());
}

export const getSession = () => session;

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function startSession(token) {
  localStorage.setItem(KEY, token);
  update({ token, endedBy: null });
}

export function endSession(endedBy) {
  localStorage.removeItem(KEY);
  update({ token: null, endedBy });
}

// Tab khác đăng nhập, đăng xuất hoặc đổi tài khoản: tải lại để không giữ dữ liệu của phiên cũ.
window.addEventListener('storage', (event) => {
  if (event.key !== KEY && event.key !== null) return;
  if (localStorage.getItem(KEY) !== session.token) window.location.reload();
});
