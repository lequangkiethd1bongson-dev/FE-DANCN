/**
 * HTTP Client kết nối Backend REST API (BE-DANCN) theo chuẩn Envelope README.md.
 * Hỗ trợ Bearer Token và chế độ QA mô phỏng lỗi UI khi kiểm thử.
 */

export const API_BASE_URL = (import.meta?.env?.VITE_API_BASE_URL || '/api/v1').replace(/\/+$/, '');
const SESSION_KEY = 'is063_session_v1';

let memorySession = null;

export function persistSession(session) {
  memorySession = session;
  try {
    if (session) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
      sessionStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Fallback gracefully if sessionStorage is unavailable
  }
}

export function getStoredSession() {
  if (memorySession) return memorySession;
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    memorySession = JSON.parse(raw);
    return memorySession;
  } catch {
    return null;
  }
}

export function createSuccessResponse(data, message = 'Thao tác thành công.', meta = null) {
  return {
    success: true,
    message,
    data,
    meta,
  };
}

export function createErrorResponse({
  httpStatus = 400,
  code = 'VALIDATION_ERROR',
  message = 'Dữ liệu không hợp lệ.',
  details = [],
  traceId = null,
}) {
  const err = new Error(message);
  err.httpStatus = httpStatus;
  err.payload = {
    success: false,
    message,
    error: {
      code,
      details,
    },
    traceId: traceId || `fe-err-${Date.now().toString(36)}`,
  };
  return err;
}

function buildUrl(endpoint, query = {}) {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const full = `${API_BASE_URL}${cleanEndpoint}`;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query || {})) {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value));
    }
  }
  const qs = params.toString();
  return qs ? `${full}?${qs}` : full;
}

export async function apiFetch(
  endpoint,
  { method = 'GET', query, body, headers = {}, isFormData = false, simulateMode = null, skipAuth = false } = {}
) {
  if (simulateMode === 'NETWORK_ERROR') {
    const netErr = new Error('Không thể kết nối máy chủ. Kiểm tra mạng và thử lại.');
    netErr.isNetworkError = true;
    throw netErr;
  }
  if (simulateMode === 'SERVER_500') {
    throw createErrorResponse({
      httpStatus: 500,
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Hệ thống đang xảy ra lỗi. Vui lòng thử lại sau.',
    });
  }
  if (simulateMode === 'FORBIDDEN_403') {
    throw createErrorResponse({
      httpStatus: 403,
      code: 'FORBIDDEN',
      message: 'Bạn không có quyền thực hiện thao tác này.',
    });
  }

  const session = getStoredSession();
  const reqHeaders = {
    Accept: 'application/json',
    ...headers,
  };

  if (!skipAuth && session?.accessToken) {
    reqHeaders.Authorization = `Bearer ${session.accessToken}`;
  }

  let fetchBody;
  if (body !== undefined && body !== null) {
    if (isFormData || body instanceof FormData) {
      fetchBody = body;
    } else {
      reqHeaders['Content-Type'] = 'application/json';
      fetchBody = JSON.stringify(body);
    }
  }

  let response;
  try {
    response = await fetch(buildUrl(endpoint, query), {
      method,
      headers: reqHeaders,
      body: fetchBody,
    });
  } catch {
    const netErr = new Error('Không thể kết nối máy chủ Backend. Kiểm tra server BE-DANCN và thử lại.');
    netErr.isNetworkError = true;
    throw netErr;
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    if (response.status === 401 && !skipAuth) {
      persistSession(null);
    }
    throw createErrorResponse({
      httpStatus: response.status,
      code: payload?.error?.code || 'HTTP_ERROR',
      message: payload?.message || `Yêu cầu thất bại (HTTP ${response.status}).`,
      details: payload?.error?.details || [],
      traceId: payload?.traceId || null,
    });
  }

  return payload;
}

export async function apiDownloadBlob(endpoint) {
  const session = getStoredSession();
  const headers = {};
  if (session?.accessToken) {
    headers.Authorization = `Bearer ${session.accessToken}`;
  }

  let response;
  try {
    response = await fetch(buildUrl(endpoint), { method: 'GET', headers });
  } catch {
    const netErr = new Error('Không thể kết nối máy chủ Backend để tải tệp.');
    netErr.isNetworkError = true;
    throw netErr;
  }

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw createErrorResponse({
      httpStatus: response.status,
      code: payload?.error?.code || 'HTTP_ERROR',
      message: payload?.message || 'Không thể tải tệp chứng từ.',
      details: payload?.error?.details || [],
    });
  }

  return await response.blob();
}
