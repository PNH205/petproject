import { endSession, getSession } from './session';

// Expo chỉ thay được biến khi viết đủ process.env.EXPO_PUBLIC_...
const BASE_URL = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '');

// Máy chủ miễn phí ngủ khi vắng khách và cần khoảng một phút để thức dậy, nên chờ lâu hơn mức đó.
const TIMEOUT_MS = 90_000;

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
  const query = Object.entries(params ?? {})
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join('&');
  return `${BASE_URL}${path}${query ? `?${query}` : ''}`;
}

async function send(url, { signal, ...options }) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, TIMEOUT_MS);
  signal?.addEventListener('abort', abort);
  if (signal?.aborted) abort();
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    return { ok: response.ok, status: response.status, text: await response.text() };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

function parse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// Trả nguyên { data, meta } của backend.
// auth: false dành cho API đăng nhập: không gửi token, và 401 của nó không làm mất phiên.
async function request(method, path, { body, params, signal, auth = true } = {}) {
  if (!BASE_URL) throw new ApiError(0, 'API_URL_MISSING', 'Ứng dụng chưa được cấu hình địa chỉ máy chủ');

  const token = auth ? getSession().token : null;
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await send(buildUrl(path, params), {
      method,
      headers,
      signal,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (err) {
    if (signal?.aborted) throw err;
    throw new ApiError(0, 'NETWORK_ERROR', 'Không kết nối được máy chủ, vui lòng kiểm tra mạng và thử lại');
  }

  const payload = parse(response.text);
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
