/**
 * Admin, Search, Reports, Audit Logs & Notifications Service kết nối REST API Backend (BE-DANCN).
 */

import { apiFetch } from './api-client.js';

const RESOURCE_PATH_MAP = {
  employees: 'employees',
  departments: 'departments',
  roles: 'roles',
  documentTypes: 'document-types',
  statuses: 'statuses',
  lcTypes: 'lc-types',
  customers: 'customers',
  beneficiaries: 'beneficiaries',
  banks: 'banks',
  creditLimits: 'credit-limits',
};

function resolveResourceSlug(resource) {
  return RESOURCE_PATH_MAP[resource] || resource;
}

/**
 * GET /api/v1/{resource}
 */
export async function listAdminRecords(resource, { keyword = '', status = 'ALL', page = 1, size = 100 } = {}, options = {}) {
  const slug = resolveResourceSlug(resource);
  return apiFetch(`/${slug}`, {
    query: { keyword, status, page, size },
    simulateMode: options.simulateMode,
  });
}

/**
 * POST / PATCH /api/v1/{resource}
 */
export async function saveAdminRecord(resource, input, { id = null } = {}, options = {}) {
  const slug = resolveResourceSlug(resource);
  const path = id ? `/${slug}/${encodeURIComponent(id)}` : `/${slug}`;
  return apiFetch(path, {
    method: id ? 'PATCH' : 'POST',
    body: input,
    simulateMode: options.simulateMode,
  });
}

/**
 * GET /api/v1/search/lc-applications
 */
export async function searchWorkflow(
  { keyword = '', statusId = 'ALL', fromDate = '', toDate = '', page = 1, size = 20 } = {},
  options = {}
) {
  return apiFetch('/search/lc-applications', {
    query: { keyword, statusId, fromDate, toDate, page, size },
    simulateMode: options.simulateMode,
  });
}

/**
 * GET /api/v1/reports
 */
export async function getReportData(
  { fromDate = '', toDate = '', statusId = 'ALL', lcTypeId = 'ALL', employeeId = 'ALL', currency = 'ALL' } = {},
  options = {}
) {
  return apiFetch('/reports', {
    query: { fromDate, toDate, statusId, lcTypeId, employeeId, currency },
    simulateMode: options.simulateMode,
  });
}

/**
 * GET /api/v1/audit-logs
 */
export async function getAuditRows(keyword = '', options = {}) {
  const res = await apiFetch('/audit-logs', {
    query: { keyword },
    simulateMode: options.simulateMode,
  });
  return res.data;
}

/**
 * GET /api/v1/notifications
 */
export async function getNotifications({ filterType = 'ALL' } = {}, options = {}) {
  return apiFetch('/notifications', {
    query: { filterType },
    simulateMode: options.simulateMode,
  });
}

/**
 * PATCH /api/v1/notifications/:notificationId/read
 */
export async function markNotificationRead(notificationId, options = {}) {
  return apiFetch(`/notifications/${encodeURIComponent(notificationId)}/read`, {
    method: 'PATCH',
    body: {},
    simulateMode: options.simulateMode,
  });
}
