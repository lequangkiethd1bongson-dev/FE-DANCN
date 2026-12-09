/**
 * Service lấy danh mục dùng chung từ Backend (BE-DANCN) theo phân quyền Actor.
 */

import { apiFetch } from './api-client.js';

export async function getMasterOptions(options = {}) {
  const res = await apiFetch('/master-data/options', {
    method: 'GET',
    simulateMode: options.simulateMode,
  });
  return res.data;
}
