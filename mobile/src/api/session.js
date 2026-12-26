import * as SecureStore from 'expo-secure-store';

const KEY = 'photo-studio.token';

function readToken() {
  try {
    return SecureStore.getItem(KEY) || null;
  } catch {
    return null; // Khóa mã hóa đã đổi nên không giải mã được: coi như chưa đăng nhập.
  }
}

// endedBy: null, 'logout' hoặc 'expired'; màn hình đăng nhập dựa vào đây để báo hết phiên.
let session = { token: readToken(), endedBy: null };
let clearing = Promise.resolve();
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

export async function startSession(token) {
  await clearing; // Lệnh xóa của phiên trước không được xóa nhầm token mới.
  await SecureStore.setItemAsync(KEY, token);
  update({ token, endedBy: null });
}

export function endSession(endedBy) {
  // Xóa lỗi thì ghi đè bằng chuỗi rỗng, để mở lại ứng dụng không vào lại phiên cũ.
  clearing = SecureStore.deleteItemAsync(KEY)
    .catch(() => SecureStore.setItemAsync(KEY, ''))
    .catch(() => {});
  update({ token: null, endedBy });
}
