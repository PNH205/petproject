import { endSession, getSession } from './session';

const BASE_URL = import.meta.env.VITE_API_URL.replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status; // 0 khi không kết nối được máy chủ
    this.code = code;
    this.details = details ?? [];
  }

  // Lỗi theo từng ô nhập: { email: 'Email không hợp lệ' }
  get fieldErrors() {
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

// Trả nguyên { data, meta } của backend.
// auth: false dành cho API đăng nhập: không gửi token, và 401 của nó không làm mất phiên.
async function request(method, path, { body, params, signal, auth = true } = {}) {
  const token = auth ? getSession().token : null;
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';

  let response;
  let payload;
  try {
    response = await fetch(buildUrl(path, params), {
      method,
      headers,
      signal,
      body: body === undefined || isForm ? body : JSON.stringify(body),
    });
    const text = await response.text();
    try {
      payload = JSON.parse(text);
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
