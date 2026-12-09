/**
 * Dashboard Service cho 5 Actor, gọi trực tiếp REST API Backend (BE-DANCN).
 */

import { apiFetch } from './api-client.js';

function applyEmptySimulation(res, simulateEmpty) {
  if (!simulateEmpty) return res;
  return {
    ...res,
    data: { ...res.data, items: [] },
    meta: { page: 1, pageSize: res.meta?.pageSize || 5, totalItems: 0, totalPages: 0 },
  };
}

/**
 * KH-DASH-01: GET /api/v1/customer/dashboard
 */
export async function getCustomerDashboard(
  { search = '', statusId = 'ALL', page = 1, pageSize = 5 } = {},
  options = {}
) {
  const res = await apiFetch('/customer/dashboard', {
    query: { search, statusId, page, pageSize },
    simulateMode: options.simulateMode,
  });
  return applyEmptySimulation(res, options.simulateEmpty);
}

/**
 * TO-DASH-01: GET /api/v1/trade-ops/dashboard
 */
export async function getTradeOpsDashboard(
  { search = '', statusId = 'ALL', page = 1, pageSize = 5 } = {},
  options = {}
) {
  const res = await apiFetch('/trade-ops/dashboard', {
    query: { search, statusId, page, pageSize },
    simulateMode: options.simulateMode,
  });
  return applyEmptySimulation(res, options.simulateEmpty);
}

/**
 * TD-DASH-01: GET /api/v1/credit/dashboard
 */
export async function getCreditDashboard(
  { search = '', statusId = 'ALL', page = 1, pageSize = 5 } = {},
  options = {}
) {
  const res = await apiFetch('/credit/dashboard', {
    query: { search, statusId, page, pageSize },
    simulateMode: options.simulateMode,
  });
  return applyEmptySimulation(res, options.simulateEmpty);
}

/**
 * QL-DASH-01: GET /api/v1/manager/dashboard
 */
export async function getManagerDashboard(
  { search = '', statusId = 'ALL', page = 1, pageSize = 5 } = {},
  options = {}
) {
  const res = await apiFetch('/manager/dashboard', {
    query: { search, statusId, page, pageSize },
    simulateMode: options.simulateMode,
  });
  return applyEmptySimulation(res, options.simulateEmpty);
}

/**
 * QT-DASH-01: GET /api/v1/admin/dashboard
 */
export async function getAdminDashboard({ search = '', page = 1, pageSize = 5 } = {}, options = {}) {
  const res = await apiFetch('/admin/dashboard', {
    query: { search, page, pageSize },
    simulateMode: options.simulateMode,
  });
  return applyEmptySimulation(res, options.simulateEmpty);
}
