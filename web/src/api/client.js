import { endSession, getSession } from './session';

const BASE_URL = import.meta.env.VITE_API_URL.replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status; // 0 khi không kết nối được máy chủ
    this.code = code;
    this.details = details ?? []; // Thường là mảng, có mã lỗi trả object.
  }

  // Lỗi theo từng ô nhập: { email: 'Email không hợp lệ' }
  get fieldErrors() {
    if (!Array.isArray(this.details)) return {};
    return Object.fromEntries(
      this.details.filter((d) => d.field).map((d) => [d.field, d.message ?? this.message])
    );
  }
}

function buildUrl(path, params) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined && value !== null && value !== '') query.set(key, value);
  }
  const text = query.toString();
  return `${BASE_URL}${path}${text ? `?${text}` : ''}`;
}

// fetch không báo được tiến độ gửi, nên tải ảnh lên dùng XMLHttpRequest. Trả { ok, status, text } như sendFetch.
function sendXhr(url, { method, headers, body, signal, onProgress }) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const abort = () => xhr.abort();
    xhr.open(method, url);
    for (const [name, value] of Object.entries(headers)) xhr.setRequestHeader(name, value);
    xhr.upload.onprogress = (event) => event.lengthComputable && onProgress(event.loaded / event.total);
    xhr.onload = () => resolve({ ok: xhr.status >= 200 && xhr.status < 300, status: xhr.status, text: xhr.responseText });
    xhr.onerror = () => reject(new Error('network'));
    xhr.onabort = () => reject(new DOMException('Đã hủy', 'AbortError'));
    xhr.onloadend = () => signal?.removeEventListener('abort', abort);
    signal?.addEventListener('abort', abort);
    if (signal?.aborted) reject(new DOMException('Đã hủy', 'AbortError'));
    else xhr.send(body);
  });
}

async function sendFetch(url, options) {
  const response = await fetch(url, options);
  return { ok: response.ok, status: response.status, text: await response.text() };
}

// Trả nguyên { data, meta } của backend.
// onProgress nhận phần đã gửi, từ 0 đến 1.
// auth: false dành cho API đăng nhập: không gửi token, và 401 của nó không làm mất phiên.
async function request(method, path, { body, params, signal, onProgress, auth = true } = {}) {
  const token = auth ? getSession().token : null;
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';

  let response;
  let payload;
  try {
    const send = onProgress ? sendXhr : sendFetch;
    response = await send(buildUrl(path, params), {
      method,
      headers,
      signal,
      onProgress,
      body: body === undefined || isForm ? body : JSON.stringify(body),
    });
    try {
      payload = JSON.parse(response.text);
    } catch {
      payload = null;
    }
  } catch (err) {
    if (signal?.aborted) throw err;
    throw new ApiError(0, 'NETWORK_ERROR', 'Không kết nối được máy chủ, vui lòng thử lại');
  }

  if (response.ok && payload) return payload;

  // So token để phản hồi trễ của phiên cũ không xóa phiên vừa đăng nhập.
  if (response.status === 401 && token && token === getSession().token) endSession('expired');

  const error = payload?.error;
  throw new ApiError(
    response.status,
    error?.code ?? 'UNKNOWN_ERROR',
    error?.message ?? 'Hệ thống gặp lỗi, vui lòng thử lại',
    error?.details
  );
}

export const api = {
  get: (path, options) => request('GET', path, options),
  post: (path, body, options) => request('POST', path, { ...options, body }),
  put: (path, body, options) => request('PUT', path, { ...options, body }),
  delete: (path, options) => request('DELETE', path, options),
};
