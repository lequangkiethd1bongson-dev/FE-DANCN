/**
 * Service quản lý Yêu cầu mở L/C (Khách hàng doanh nghiệp) kết nối Backend REST API.
 */

import { apiFetch } from './api-client.js';

/**
 * GET /api/v1/lc-applications/create-options
 */
export async function getCreateOptions(_params = {}, options = {}) {
  return apiFetch('/lc-applications/create-options', {
    method: 'GET',
    simulateMode: options.simulateMode,
  });
}

/**
 * GET /api/v1/lc-applications
 */
export async function getLcRequests(
  { search = '', statusId = 'ALL', currency = 'ALL', page = 1, pageSize = 8 } = {},
  options = {}
) {
  const res = await apiFetch('/lc-applications', {
    query: { keyword: search, statusId, currency, page, pageSize },
    simulateMode: options.simulateMode,
  });
  return {
    ...res,
    data: {
      items: options.simulateEmpty ? [] : res.data,
    },
  };
}

/**
 * GET /api/v1/lc-applications/:applicationId
 */
export async function getLcRequestById(requestId, _params = {}, options = {}) {
  const res = await apiFetch(`/lc-applications/${encodeURIComponent(requestId)}`, {
    method: 'GET',
    simulateMode: options.simulateMode,
  });
  return {
    ...res,
    data: {
      request: res.data,
      documents: res.data.documents || [],
      supplements: res.data.supplements || [],
      approvals: res.data.approvals || [],
      deposits: res.data.deposits || [],
      fees: res.data.fees || [],
      letterOfCredit: res.data.letterOfCredit || null,
    },
  };
}

/**
 * POST /api/v1/lc-applications
 */
export async function createLcRequest(payload, _params = {}, options = {}) {
  return apiFetch('/lc-applications', {
    method: 'POST',
    body: payload,
    simulateMode: options.simulateMode,
  });
}

/**
 * PATCH /api/v1/lc-applications/:applicationId
 */
export async function updateLcRequest(requestId, payload, _params = {}, options = {}) {
  return apiFetch(`/lc-applications/${encodeURIComponent(requestId)}`, {
    method: 'PATCH',
    body: payload,
    simulateMode: options.simulateMode,
  });
}

/**
 * POST /api/v1/lc-applications/:applicationId/submit
 */
export async function submitLcRequest(requestId, _params = {}, options = {}) {
  return apiFetch(`/lc-applications/${encodeURIComponent(requestId)}/submit`, {
    method: 'POST',
    body: {},
    simulateMode: options.simulateMode,
  });
}
