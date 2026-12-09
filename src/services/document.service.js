/**
 * Service quản lý Chứng từ (CHUNGTU) và Yêu cầu bổ sung (YEUCAUBOSUNG)
 * Gọi REST API Backend (BE-DANCN) với multipart/form-data.
 */

import { apiDownloadBlob, apiFetch, createSuccessResponse } from './api-client.js';

export const MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024;
export const ALLOWED_MIME_TYPES = ['application/pdf', 'image/png', 'image/jpeg'];
export const ALLOWED_EXTENSIONS = ['.pdf', '.png', '.jpg', '.jpeg'];

export function validateDocumentFile(file) {
  if (!file) {
    return {
      httpStatus: 422,
      code: 'VALIDATION_ERROR',
      message: 'Vui lòng chọn tệp chứng từ để tải lên.',
    };
  }
  const lowerName = (file.name || '').toLowerCase();
  const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const hasValidMime = !file.type || ALLOWED_MIME_TYPES.includes(file.type);
  if (!hasValidExt || !hasValidMime) {
    return {
      httpStatus: 415,
      code: 'UNSUPPORTED_MEDIA_TYPE',
      message: 'Định dạng file không được hỗ trợ. Chỉ chấp nhận PDF, PNG hoặc JPG/JPEG.',
    };
  }
  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    return {
      httpStatus: 413,
      code: 'FILE_TOO_LARGE',
      message: 'File vượt quá dung lượng cho phép (tối đa 10 MB).',
    };
  }
  return null;
}

/**
 * GET /api/v1/customer/documents
 */
export async function getCustomerDocuments({ requestId = 'ALL' } = {}, options = {}) {
  return apiFetch('/customer/documents', {
    query: { requestId },
    simulateMode: options.simulateMode,
  });
}

/**
 * POST /api/v1/lc-applications/:applicationId/documents (multipart/form-data)
 */
export async function uploadDocument(requestId, formData, _params = {}, options = {}) {
  return apiFetch(`/lc-applications/${encodeURIComponent(requestId)}/documents`, {
    method: 'POST',
    body: formData,
    isFormData: true,
    simulateMode: options.simulateMode,
  });
}

/**
 * GET /api/v1/documents/:documentId/download
 */
export async function downloadDocument(documentId, { fileName = '' } = {}) {
  const blob = await apiDownloadBlob(`/documents/${encodeURIComponent(documentId)}/download`);
  return createSuccessResponse({
    file: blob,
    fileName: fileName || `${documentId}.pdf`,
    mimeType: blob.type,
  });
}

/**
 * POST /api/v1/supplement-requests/:id/respond
 */
export async function respondToSupplement(supplementId, { responseContent }, _params = {}, options = {}) {
  return apiFetch(`/supplement-requests/${encodeURIComponent(supplementId)}/respond`, {
    method: 'POST',
    body: { responseContent },
    simulateMode: options.simulateMode,
  });
}
