/**
 * Service lấy danh mục dùng chung từ Backend (BE-DANCN) theo phân quyền Actor.
 */

import { apiFetch, getStoredSession } from './api-client.js';

let cachedToken = null;
let cachedOptions = null;
let cachedAt = 0;
let inFlightPromise = null;
const MASTER_CACHE_TTL_MS = 30000;

export function clearMasterOptionsCache() {
  cachedToken = null;
  cachedOptions = null;
  cachedAt = 0;
}

export async function getMasterOptions(options = {}) {
  const token = getStoredSession()?.accessToken || null;
  if (!options.simulateMode && !options.forceRefresh && token && cachedToken === token && cachedOptions && Date.now() - cachedAt < MASTER_CACHE_TTL_MS) {
    return cachedOptions;
  }
  if (!options.simulateMode && inFlightPromise && cachedToken === token) {
    return inFlightPromise;
  }

  const reqPromise = apiFetch('/master-data/options', {
    method: 'GET',
    simulateMode: options.simulateMode,
  }).then((res) => {
    if (!options.simulateMode && token) {
      cachedToken = token;
      cachedOptions = res.data;
      cachedAt = Date.now();
    }
    return res.data;
  }).finally(() => {
    if (inFlightPromise === reqPromise) {
      inFlightPromise = null;
    }
  });

  if (!options.simulateMode) {
    cachedToken = token;
    inFlightPromise = reqPromise;
  }
  return reqPromise;
}
