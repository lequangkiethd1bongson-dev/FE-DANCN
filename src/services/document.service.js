/**
 * Service quản lý Chứng từ (CHUNGTU) và Yêu cầu bổ sung (YEUCAUBOSUNG) - Giai đoạn 2.
 * Áp dụng chuẩn multipart/form-data (không chuyển PDF sang Base64).
 */

import {
  MOCK_CHUNG_TU,
  MOCK_HO_SO_LC,
  MOCK_LICH_SU_XU_LY,
  MOCK_LOAI_CHUNG_TU,
  MOCK_NHAN_VIEN,
  MOCK_YEU_CAU_BO_SUNG,
} from '../mocks/db.mock.js';
import { createErrorResponse, createSuccessResponse, simulateMockRequest } from './api-client.js';

export const MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024; // Đề xuất 10 MB cần xác nhận nghiệp vụ
export const ALLOWED_MIME_TYPES = ['application/pdf', 'image/png', 'image/jpeg'];
export const ALLOWED_EXTENSIONS = ['.pdf', '.png', '.jpg', '.jpeg'];
const uploadedFiles = new Map();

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
export async function getCustomerDocuments({ customerId = 'KHDN001', requestId = 'ALL' } = {}, options = {}) {
  return simulateMockRequest(() => {
    const ownRequests = MOCK_HO_SO_LC.filter((h) => h.maKHDN === customerId);
    const ownIds = new Set(ownRequests.map((r) => r.maHoSoLC));

    const documents = MOCK_CHUNG_TU.filter(
      (d) => ownIds.has(d.maHoSoLC) && (requestId === 'ALL' || d.maHoSoLC === requestId)
    ).map((d) => {
      const docType = MOCK_LOAI_CHUNG_TU.find((t) => t.maLoaiChungTu === d.maLoaiChungTu);
      return {
        documentId: d.maChungTu,
        requestId: d.maHoSoLC,
        documentTypeId: d.maLoaiChungTu,
        documentTypeName: docType ? docType.tenLoaiChungTu : d.maLoaiChungTu,
        documentNumber: d.soHieuChungTu,
        documentName: d.tenChungTu,
        fileName: d.tenFile,
        storagePath: d.duongDanLuuTru,
        mimeType: d.dinhDangFile,
        fileSize: d.dungLuongFile,
        uploadedAt: d.ngayTaiLen,
        version: d.phienBan,
        checkStatus: d.trangThaiKiemTra,
        checkResult: d.ketQuaKiemTra,
        note: d.ghiChu,
      };
    });

    const supplements = MOCK_YEU_CAU_BO_SUNG.filter(
      (y) => ownIds.has(y.maHoSoLC) && (requestId === 'ALL' || y.maHoSoLC === requestId)
    ).map((y) => {
      const staff = MOCK_NHAN_VIEN.find((n) => n.maNV === y.maNV);
      return {
        supplementId: y.maYeuCauBS,
        requestId: y.maHoSoLC,
        officerName: staff ? staff.hoTen : y.maNV,
        requestedAt: y.ngayYeuCau,
        requestContent: y.noiDungYeuCau,
        dueDate: y.hanBoSung,
        respondedAt: y.ngayPhanHoi,
        responseContent: y.noiDungPhanHoi,
        responseStatus: y.trangThaiPhanHoi,
      };
    });

    return createSuccessResponse(
      {
        requests: ownRequests.map((r) => ({
          requestId: r.maHoSoLC,
          contractNumber: r.soHopDongNgoaiThuong,
          statusId: r.maTrangThai,
        })),
        documentTypes: MOCK_LOAI_CHUNG_TU.map((t) => ({
          documentTypeId: t.maLoaiChungTu,
          name: t.tenLoaiChungTu,
          group: t.nhomChungTu,
          isMandatory: t.batBuoc,
          condition: t.dieuKienApDung,
        })),
        documents: options.simulateEmpty ? [] : documents,
        supplements: options.simulateEmpty ? [] : supplements,
      },
      'Lấy danh sách chứng từ và yêu cầu bổ sung thành công.'
    );
  }, options);
}

/**
 * POST /api/v1/lc-applications/{applicationId}/documents (multipart/form-data)
 */
export async function uploadDocument(requestId, formData, { customerId = 'KHDN001' } = {}, options = {}) {
  return simulateMockRequest(
    () => {
      const lc = MOCK_HO_SO_LC.find((h) => h.maHoSoLC === requestId);
      if (!lc) {
        throw createErrorResponse({ httpStatus: 404, code: 'NOT_FOUND', message: 'Không tìm thấy hồ sơ L/C.' });
      }
      if (lc.maKHDN !== customerId) {
        throw createErrorResponse({ httpStatus: 403, code: 'FORBIDDEN', message: 'Bạn không có quyền tải chứng từ cho hồ sơ này.' });
      }
      if (!['TT01', 'TT04'].includes(lc.maTrangThai)) {
        throw createErrorResponse({
          httpStatus: 409,
          code: 'CONFLICT',
          message: 'Chỉ được tải thêm chứng từ khi hồ sơ ở trạng thái Nháp hoặc Yêu cầu bổ sung.',
        });
      }

      const file = formData.get('file');
      const documentTypeId = String(formData.get('documentTypeId') || '');
      const documentNumber = String(formData.get('documentNumber') || '').trim();
      const documentName = String(formData.get('documentName') || '').trim();
      const note = String(formData.get('note') || '').trim();

      const details = [];
      if (!documentTypeId || !MOCK_LOAI_CHUNG_TU.some((t) => t.maLoaiChungTu === documentTypeId)) {
        details.push({ field: 'documentTypeId', code: 'REQUIRED', message: 'Vui lòng chọn loại chứng từ.' });
      }
      if (!documentNumber) {
        details.push({ field: 'documentNumber', code: 'REQUIRED', message: 'Số hiệu chứng từ không được để trống.' });
      }
      if (!documentName) {
        details.push({ field: 'documentName', code: 'REQUIRED', message: 'Tên chứng từ không được để trống.' });
      }
      if (details.length > 0) {
        throw createErrorResponse({
          httpStatus: 422,
          code: 'VALIDATION_ERROR',
          message: 'Thông tin chứng từ chưa hợp lệ.',
          details,
        });
      }

      const fileError = validateDocumentFile(file);
      if (fileError) {
        throw createErrorResponse(fileError);
      }

      const existingSameType = MOCK_CHUNG_TU.filter(
        (d) => d.maHoSoLC === requestId && d.maLoaiChungTu === documentTypeId
      );
      const nextVersion = existingSameType.length + 1;
      const newDocId = `CT${String(MOCK_CHUNG_TU.length + 1).padStart(3, '0')}`;
      const nowIso = new Date().toISOString();

      const docRecord = {
        maChungTu: newDocId,
        maHoSoLC: requestId,
        maLoaiChungTu: documentTypeId,
        soHieuChungTu: documentNumber,
        tenChungTu: documentName,
        tenFile: file.name,
        duongDanLuuTru: `/storage/lc/${requestId}/v${nextVersion}-${file.name}`,
        dinhDangFile: file.type || 'application/octet-stream',
        dungLuongFile: file.size,
        ngayTaiLen: nowIso,
        phienBan: nextVersion,
        trangThaiKiemTra: 'CHO_KIEM_TRA',
        ketQuaKiemTra: null,
        ghiChu: note || null,
      };

      MOCK_CHUNG_TU.unshift(docRecord);
      uploadedFiles.set(newDocId, file);

      return createSuccessResponse(
        {
          documentId: docRecord.maChungTu,
          requestId: docRecord.maHoSoLC,
          documentTypeId: docRecord.maLoaiChungTu,
          fileName: docRecord.tenFile,
          storagePath: docRecord.duongDanLuuTru,
          mimeType: docRecord.dinhDangFile,
          fileSize: docRecord.dungLuongFile,
          version: docRecord.phienBan,
          uploadedAt: docRecord.ngayTaiLen,
          checkStatus: docRecord.trangThaiKiemTra,
        },
        'Tải lên chứng từ thành công.'
      );
    },
    { delay: 450, ...options }
  );
}

/**
 * GET /api/v1/documents/:documentId/download
 * Uploaded bytes stay in a volatile map; the approved schema stores metadata only.
 */
export async function downloadDocument(documentId, { customerId = null } = {}, options = {}) {
  return simulateMockRequest(() => {
    const document = MOCK_CHUNG_TU.find((item) => item.maChungTu === documentId);
    if (!document) {
      throw createErrorResponse({ httpStatus: 404, code: 'NOT_FOUND', message: 'Không tìm thấy chứng từ.' });
    }
    if (customerId) {
      const request = MOCK_HO_SO_LC.find((item) => item.maHoSoLC === document.maHoSoLC);
      if (!request || request.maKHDN !== customerId) {
        throw createErrorResponse({ httpStatus: 403, code: 'FORBIDDEN', message: 'Bạn không có quyền tải chứng từ này.' });
      }
    }
    const file = uploadedFiles.get(documentId);
    if (!file) {
      throw createErrorResponse({
        httpStatus: 404,
        code: 'FILE_NOT_AVAILABLE',
        message: 'Mock hiện chỉ có metadata cho tệp mẫu; bytes của tệp chưa được lưu trong phiên này.',
      });
    }
    return createSuccessResponse({ file, fileName: document.tenFile, mimeType: document.dinhDangFile });
  }, options);
}

/**
 * POST /api/v1/supplement-requests/:id/respond
 */
export async function respondToSupplement(supplementId, { responseContent }, { customerId = 'KHDN001' } = {}, options = {}) {
  return simulateMockRequest(() => {
    const sup = MOCK_YEU_CAU_BO_SUNG.find((y) => y.maYeuCauBS === supplementId);
    if (!sup) {
      throw createErrorResponse({ httpStatus: 404, code: 'NOT_FOUND', message: 'Không tìm thấy yêu cầu bổ sung.' });
    }
    const lc = MOCK_HO_SO_LC.find((h) => h.maHoSoLC === sup.maHoSoLC);
    if (!lc || lc.maKHDN !== customerId) {
      throw createErrorResponse({ httpStatus: 403, code: 'FORBIDDEN', message: 'Bạn không có quyền phản hồi yêu cầu bổ sung này.' });
    }
    if (sup.trangThaiPhanHoi === 'DA_PHAN_HOI') {
      throw createErrorResponse({ httpStatus: 409, code: 'CONFLICT', message: 'Yêu cầu bổ sung này đã được phản hồi trước đó.' });
    }

    const clean = (responseContent || '').trim();
    if (clean.length < 10) {
      throw createErrorResponse({
        httpStatus: 422,
        code: 'VALIDATION_ERROR',
        message: 'Nội dung giải trình bổ sung chưa đầy đủ.',
        details: [
          {
            field: 'responseContent',
            code: 'MIN_LENGTH',
            message: 'Vui lòng nhập nội dung phản hồi tối thiểu 10 ký tự.',
          },
        ],
      });
    }

    const nowIso = new Date().toISOString();
    sup.ngayPhanHoi = nowIso;
    sup.noiDungPhanHoi = clean;
    sup.trangThaiPhanHoi = 'DA_PHAN_HOI';

    const oldStatus = lc.maTrangThai;
    if (lc.maTrangThai === 'TT04') {
      lc.maTrangThai = 'TT03';
    }

    MOCK_LICH_SU_XU_LY.unshift({
      maLichSu: `LS${String(MOCK_LICH_SU_XU_LY.length + 1).padStart(3, '0')}`,
      maHoSoLC: lc.maHoSoLC,
      maNV: null,
      maKHDN: customerId,
      maTrangThaiCu: oldStatus,
      maTrangThaiMoi: lc.maTrangThai,
      hanhDong: 'PHAN_HOI_BO_SUNG',
      noiDung: `Khách hàng gửi phản hồi bổ sung (${supplementId}): ${clean}`,
      thoiGian: nowIso,
    });

    return createSuccessResponse(
      {
        supplementId: sup.maYeuCauBS,
        requestId: lc.maHoSoLC,
        responseStatus: sup.trangThaiPhanHoi,
        respondedAt: sup.ngayPhanHoi,
        newRequestStatusId: lc.maTrangThai,
      },
      'Gửi phản hồi bổ sung hồ sơ thành công.'
    );
  }, options);
}
