/**
 * Service Thông báo xử lý kết nối REST API Backend (/api/v1/notifications).
 */

import { apiFetch } from './api-client.js';

export async function getCustomerNotifications({ filterType = 'ALL' } = {}, options = {}) {
  return apiFetch('/notifications', {
    query: { filterType },
    simulateMode: options.simulateMode,
  });
}
