/**
 * Auth Service kết nối REST API Backend (/api/v1/auth/*).
 * Phiên JWT được lưu trong sessionStorage để hỗ trợ tải lại trang.
 */

import { DEMO_LOGIN_PRESETS } from '../constants/actors.js';
import { apiFetch, getStoredSession, persistSession } from './api-client.js';
import { clearMasterOptionsCache } from './master-data.service.js';

export const MOCK_ACCOUNTS = DEMO_LOGIN_PRESETS;
export { getStoredSession };

/**
 * POST /api/v1/auth/login
 */
export async function login({ username, password, actorCode }, options = {}) {
  const res = await apiFetch('/auth/login', {
    method: 'POST',
    body: { username, password, actorCode },
    skipAuth: true,
    simulateMode: options.simulateMode,
  });
  persistSession(res.data);
  return res;
}

/**
 * GET /api/v1/auth/me
 */
export async function getCurrentSession(options = {}) {
  const res = await apiFetch('/auth/me', {
    method: 'GET',
    simulateMode: options.simulateMode,
  });
  if (res?.data) {
    persistSession(res.data);
  }
  return res;
}

/**
 * POST /api/v1/auth/logout
 */
export async function logout(options = {}) {
  try {
    if (getStoredSession()?.accessToken) {
      return await apiFetch('/auth/logout', {
        method: 'POST',
        body: {},
        simulateMode: options.simulateMode,
      });
    }
  } finally {
    persistSession(null);
    clearMasterOptionsCache();
  }
  return { success: true, message: 'Đã đăng xuất khỏi hệ thống.', data: { loggedOut: true }, meta: null };
}
