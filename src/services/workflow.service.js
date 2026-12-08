/**
 * Mock workflow operations mapped to the 19 approved business tables.
 * Assessments and LC drafts stay in memory because the schema has no approved
 * persistence table for them (NEEDS_CONFIRMATION in the frontend specification).
 */

import {
  MOCK_BEN_THU_HUONG,
  MOCK_CHUNG_TU,
  MOCK_HAN_MUC,
  MOCK_HO_SO_LC,
  MOCK_KHACH_HANG_DN,
  MOCK_KY_QUY,
  MOCK_LICH_SU_XU_LY,
  MOCK_LOAI_CHUNG_TU,
  MOCK_LOAI_LC,
  MOCK_NGAN_HANG_LIEN_QUAN,
  MOCK_NHAN_VIEN,
  MOCK_PHE_DUYET,
  MOCK_PHI_MO_LC,
  MOCK_THAM_GIA_NGAN_HANG_LC,
  MOCK_THU_TIN_DUNG,
  MOCK_TRANG_THAI,
  MOCK_YEU_CAU_BO_SUNG,
} from '../mocks/db.mock.js';
import { createErrorResponse, createSuccessResponse, simulateMockRequest } from './api-client.js';
import { mapLcRecord } from './lc-request.service.js';

const conditionChecks = new Map();
const collateralAssessments = new Map();
const letterDrafts = new Map();

function requireApplication(requestId) {
  const application = MOCK_HO_SO_LC.find((item) => item.maHoSoLC === requestId);
  if (!application) {
    throw createErrorResponse({ httpStatus: 404, code: 'NOT_FOUND', message: 'Không tìm thấy hồ sơ mở L/C.' });
  }
  return application;
}

function appendHistory(application, { employeeId = null, customerId = null, action, content, newStatus = application.maTrangThai }) {
  const previousStatus = application.maTrangThai;
  application.maTrangThai = newStatus;
  MOCK_LICH_SU_XU_LY.unshift({
    maLichSu: `LS${String(Date.now()).slice(-8)}`,
    maHoSoLC: application.maHoSoLC,
    maNV: employeeId,
    maKHDN: customerId,
    maTrangThaiCu: previousStatus,
    maTrangThaiMoi: newStatus,
    hanhDong: action,
    noiDung: content,
    thoiGian: new Date().toISOString(),
  });
}

function makePage(items, { page = 1, size = 20 } = {}) {
  const safeSize = Math.min(100, Math.max(1, Number(size) || 20));
  const totalItems = items.length;
  const totalPages = Math.ceil(totalItems / safeSize);
  const safePage = Math.min(Math.max(1, Number(page) || 1), Math.max(1, totalPages));
  return {
    items: items.slice((safePage - 1) * safeSize, safePage * safeSize),
    meta: { page: safePage, size: safeSize, total: totalItems, totalPages },
  };
}

function enrichApplication(application) {
  const mapped = mapLcRecord(application);
  const creditLimit = MOCK_HAN_MUC.find((item) => item.maHanMuc === application.maHanMuc);
  const approval = MOCK_PHE_DUYET
    .filter((item) => item.maHoSoLC === application.maHoSoLC)
    .sort((a, b) => b.lanPheDuyet - a.lanPheDuyet)[0];
  return {
    ...mapped,
    creditLimit,
    documents: MOCK_CHUNG_TU.filter((item) => item.maHoSoLC === application.maHoSoLC),
    supplements: MOCK_YEU_CAU_BO_SUNG.filter((item) => item.maHoSoLC === application.maHoSoLC),
    approvals: MOCK_PHE_DUYET.filter((item) => item.maHoSoLC === application.maHoSoLC),
    deposits: MOCK_KY_QUY.filter((item) => item.maHoSoLC === application.maHoSoLC),
    fees: MOCK_PHI_MO_LC.filter((item) => item.maHoSoLC === application.maHoSoLC),
    letterOfCredit: MOCK_THU_TIN_DUNG.find((item) => item.maHoSoLC === application.maHoSoLC) || null,
    latestApproval: approval || null,
    conditionCheck: conditionChecks.get(application.maHoSoLC) || null,
    collateralAssessment: collateralAssessments.get(application.maHoSoLC) || null,
  };
}

/**
 * GET /api/v1/lc-applications
 */
export async function listApplications(
  { keyword = '', statusId = 'ALL', lcTypeId = 'ALL', assigneeId = 'ALL', fromDate = '', toDate = '', customerId = null, page = 1, size = 20 } = {},
  options = {}
) {
  return simulateMockRequest(() => {
    const query = keyword.trim().toLowerCase();
    const filtered = MOCK_HO_SO_LC
      .filter((item) => !customerId || item.maKHDN === customerId)
      .map(enrichApplication)
      .filter((item) => {
        if (statusId !== 'ALL' && item.statusId !== statusId) return false;
        if (lcTypeId !== 'ALL' && item.lcTypeId !== lcTypeId) return false;
        if (assigneeId !== 'ALL' && item.assignedOfficerId !== assigneeId) return false;
        const dateValue = (item.submittedAt || item.createdAt || '').slice(0, 10);
        if (fromDate && dateValue < fromDate) return false;
        if (toDate && dateValue > toDate) return false;
        if (!query) return true;
        return [
          item.requestId,
          item.customerName,
          item.beneficiaryName,
          item.contractNumber,
          item.goodsDescription,
          item.letterOfCredit?.soLC,
        ].filter(Boolean).join(' ').toLowerCase().includes(query);
      });
    const result = makePage(filtered, { page, size });
    return createSuccessResponse(result.items, 'Lấy danh sách hồ sơ L/C thành công.', result.meta);
  }, options);
}

/**
 * GET /api/v1/lc-applications/:applicationId
 */
export async function getApplicationDetail(requestId, { customerId = null } = {}, options = {}) {
  return simulateMockRequest(() => {
    const application = requireApplication(requestId);
    if (customerId && application.maKHDN !== customerId) {
      throw createErrorResponse({ httpStatus: 403, code: 'FORBIDDEN', message: 'Bạn không có quyền truy cập hồ sơ này.' });
    }
    return createSuccessResponse(enrichApplication(application), 'Lấy chi tiết hồ sơ mở L/C thành công.');
  }, options);
}

/**
 * GET /api/v1/lc-applications/:applicationId/history
 */
export async function getApplicationHistory(requestId, options = {}) {
  return simulateMockRequest(() => {
    requireApplication(requestId);
    const history = MOCK_LICH_SU_XU_LY
      .filter((item) => item.maHoSoLC === requestId)
      .slice()
      .sort((a, b) => new Date(b.thoiGian) - new Date(a.thoiGian))
      .map((item) => ({
        ...item,
        actorName:
          MOCK_NHAN_VIEN.find((staff) => staff.maNV === item.maNV)?.hoTen ||
          MOCK_KHACH_HANG_DN.find((customer) => customer.maKHDN === item.maKHDN)?.tenDoanhNghiep ||
          'Hệ thống',
        oldStatusName: MOCK_TRANG_THAI.find((status) => status.maTrangThai === item.maTrangThaiCu)?.tenTrangThai || '—',
        newStatusName: MOCK_TRANG_THAI.find((status) => status.maTrangThai === item.maTrangThaiMoi)?.tenTrangThai || '—',
      }));
    return createSuccessResponse(history, 'Lấy lịch sử xử lý hồ sơ thành công.');
  }, options);
}

/**
 * POST /api/v1/lc-applications/:applicationId/receive
 */
export async function receiveApplication(requestId, employeeId, options = {}) {
  return simulateMockRequest(() => {
    const application = requireApplication(requestId);
    if (application.maTrangThai !== 'TT02') {
      throw createErrorResponse({ httpStatus: 409, code: 'CONFLICT', message: 'Chỉ hồ sơ đã nộp mới có thể tiếp nhận.' });
    }
    if (!MOCK_NHAN_VIEN.some((staff) => staff.maNV === employeeId)) {
      throw createErrorResponse({ httpStatus: 422, code: 'VALIDATION_ERROR', message: 'Nhân viên phụ trách không hợp lệ.' });
    }
    application.maNVPhuTrach = employeeId;
    appendHistory(application, {
      employeeId,
      action: 'TIEP_NHAN_HO_SO',
      content: `Trade Ops tiếp nhận hồ sơ và phân công cho ${MOCK_NHAN_VIEN.find((staff) => staff.maNV === employeeId).hoTen}.`,
      newStatus: 'TT03',
    });
    return createSuccessResponse(enrichApplication(application), 'Tiếp nhận hồ sơ thành công.');
  }, options);
}

/**
 * PATCH /api/v1/documents/:documentId/check-result
 */
export async function updateDocumentCheck(documentId, { checkStatus, checkResult, note }, { employeeId = 'NV001' } = {}, options = {}) {
  return simulateMockRequest(() => {
    const document = MOCK_CHUNG_TU.find((item) => item.maChungTu === documentId);
    if (!document) throw createErrorResponse({ httpStatus: 404, code: 'NOT_FOUND', message: 'Không tìm thấy chứng từ.' });
    const application = requireApplication(document.maHoSoLC);
    if (application.maTrangThai !== 'TT03') {
      throw createErrorResponse({ httpStatus: 409, code: 'CONFLICT', message: 'Hồ sơ không ở bước kiểm tra chứng từ.' });
    }
    if (!checkStatus || !checkResult.trim()) {
      throw createErrorResponse({
        httpStatus: 422,
        code: 'VALIDATION_ERROR',
        message: 'Kết quả kiểm tra chưa hợp lệ.',
        details: [{ field: 'checkResult', code: 'REQUIRED', message: 'Hãy nhập kết quả kiểm tra chứng từ.' }],
      });
    }
    document.trangThaiKiemTra = checkStatus;
    document.ketQuaKiemTra = checkResult.trim();
    document.ghiChu = note.trim() || null;
    MOCK_LICH_SU_XU_LY.unshift({
      maLichSu: `LS${String(Date.now()).slice(-8)}`,
      maHoSoLC: application.maHoSoLC,
      maNV: employeeId,
      maKHDN: null,
      maTrangThaiCu: application.maTrangThai,
      maTrangThaiMoi: application.maTrangThai,
      hanhDong: 'KIEM_TRA_CHUNG_TU',
      noiDung: `Cập nhật kiểm tra ${document.tenChungTu}: ${checkResult.trim()}`,
      thoiGian: new Date().toISOString(),
    });
    return createSuccessResponse(document, 'Cập nhật kết quả kiểm tra chứng từ thành công.');
  }, options);
}

/**
 * POST /api/v1/lc-applications/:applicationId/supplement-requests
 */
export async function createSupplementRequest(requestId, { content, dueDate }, { employeeId = 'NV001' } = {}, options = {}) {
  return simulateMockRequest(() => {
    const application = requireApplication(requestId);
    if (application.maTrangThai !== 'TT03') {
      throw createErrorResponse({ httpStatus: 409, code: 'CONFLICT', message: 'Chỉ có thể yêu cầu bổ sung khi đang kiểm tra hồ sơ.' });
    }
    const cleanContent = (content || '').trim();
    if (cleanContent.length < 10 || !dueDate) {
      throw createErrorResponse({
        httpStatus: 422,
        code: 'VALIDATION_ERROR',
        message: 'Thông tin yêu cầu bổ sung chưa hợp lệ.',
        details: [
          ...(cleanContent.length < 10 ? [{ field: 'content', code: 'MIN_LENGTH', message: 'Nội dung cần tối thiểu 10 ký tự.' }] : []),
          ...(!dueDate ? [{ field: 'dueDate', code: 'REQUIRED', message: 'Vui lòng chọn hạn bổ sung.' }] : []),
        ],
      });
    }
    const supplement = {
      maYeuCauBS: `YCBS${String(MOCK_YEU_CAU_BO_SUNG.length + 1).padStart(3, '0')}`,
      maHoSoLC: requestId,
      maNV: employeeId,
      ngayYeuCau: new Date().toISOString(),
      noiDungYeuCau: cleanContent,
      hanBoSung: dueDate,
      ngayPhanHoi: null,
      noiDungPhanHoi: null,
      trangThaiPhanHoi: 'CHO_BO_SUNG',
    };
    MOCK_YEU_CAU_BO_SUNG.unshift(supplement);
    appendHistory(application, {
      employeeId,
      action: 'YEU_CAU_BO_SUNG',
      content: cleanContent,
      newStatus: 'TT04',
    });
    return createSuccessResponse(supplement, 'Tạo yêu cầu bổ sung hồ sơ thành công.');
  }, options);
}

/**
 * POST /api/v1/lc-applications/:applicationId/complete-document-check
 */
export async function completeDocumentCheck(requestId, { conclusion, note = '' }, { employeeId = 'NV001' } = {}, options = {}) {
  return simulateMockRequest(() => {
    const application = requireApplication(requestId);
    if (application.maTrangThai !== 'TT03') {
      throw createErrorResponse({ httpStatus: 409, code: 'CONFLICT', message: 'Hồ sơ không ở bước kiểm tra chứng từ.' });
    }
    const documents = MOCK_CHUNG_TU.filter((doc) => doc.maHoSoLC === requestId);
    const requiredTypes = MOCK_LOAI_CHUNG_TU.filter((type) => type.batBuoc);
    const missing = requiredTypes.filter((type) => !documents.some((doc) => doc.maLoaiChungTu === type.maLoaiChungTu));
    const unresolved = documents.filter((doc) => doc.trangThaiKiemTra !== 'HOP_LE');
    if (missing.length || unresolved.length) {
      throw createErrorResponse({
        httpStatus: 409,
        code: 'BUSINESS_RULE_VIOLATION',
        message: 'Chưa thể hoàn tất kiểm tra: còn chứng từ bắt buộc thiếu hoặc chưa đạt.',
      });
    }
    appendHistory(application, {
      employeeId,
      action: 'HOAN_TAT_KIEM_TRA_CHUNG_TU',
      content: `${conclusion.trim()}${note.trim() ? ` — ${note.trim()}` : ''}`,
      newStatus: 'TT05',
    });
    return createSuccessResponse(enrichApplication(application), 'Hoàn tất kiểm tra hồ sơ thành công.');
  }, options);
}

/**
 * GET /api/v1/lc-applications/:applicationId/opening-conditions
 */
export async function getOpeningConditions(requestId, options = {}) {
  return simulateMockRequest(() => {
    const application = requireApplication(requestId);
    const detail = enrichApplication(application);
    const matchingLimit = detail.creditLimit;
    return createSuccessResponse({
      application: detail,
      creditLimit: matchingLimit,
      conditionCheck: conditionChecks.get(requestId) || null,
      collateralAssessment: collateralAssessments.get(requestId) || null,
      collateralRequired: Number(application.tyLeKyQuyDeNghi) < 100,
      persistenceNote: 'Kết quả thẩm định tài sản bảo đảm chưa có bảng lưu trong schema; bản mock chỉ tồn tại trong bộ nhớ.',
    }, 'Lấy điều kiện mở L/C thành công.');
  }, options);
}

/**
 * POST /api/v1/lc-applications/:applicationId/collateral-assessment
 * The assessment is volatile mock state: no approved table exists in the schema.
 */
export async function saveCollateralAssessment(requestId, { conclusion, assessmentNote, assessedAt }, { employeeId = 'NV002' } = {}, options = {}) {
  return simulateMockRequest(() => {
    const application = requireApplication(requestId);
    if (Number(application.tyLeKyQuyDeNghi) >= 100) {
      throw createErrorResponse({ httpStatus: 409, code: 'BUSINESS_RULE_VIOLATION', message: 'Hồ sơ ký quỹ 100% không cần thẩm định tài sản bảo đảm.' });
    }
    if (!['TT05', 'TT06'].includes(application.maTrangThai)) {
      throw createErrorResponse({ httpStatus: 409, code: 'CONFLICT', message: 'Hồ sơ chưa ở bước thẩm định tín dụng.' });
    }
    if (!conclusion.trim() || !assessmentNote.trim()) {
      throw createErrorResponse({
        httpStatus: 422,
        code: 'VALIDATION_ERROR',
        message: 'Thông tin thẩm định chưa đầy đủ.',
        details: [
          ...(!conclusion.trim() ? [{ field: 'conclusion', code: 'REQUIRED', message: 'Vui lòng nhập kết luận thẩm định.' }] : []),
          ...(!assessmentNote.trim() ? [{ field: 'assessmentNote', code: 'REQUIRED', message: 'Vui lòng nhập ý kiến thẩm định.' }] : []),
        ],
      });
    }
    const assessment = {
      conclusion: conclusion.trim(),
      assessmentNote: assessmentNote.trim(),
      assessedAt: assessedAt || new Date().toISOString(),
      employeeId,
      needsConfirmation: true,
    };
    collateralAssessments.set(requestId, assessment);
    MOCK_LICH_SU_XU_LY.unshift({
      maLichSu: `LS${String(Date.now()).slice(-8)}`,
      maHoSoLC: requestId,
      maNV: employeeId,
      maKHDN: null,
      maTrangThaiCu: application.maTrangThai,
      maTrangThaiMoi: application.maTrangThai,
      hanhDong: 'THAM_DINH_TAI_SAN_BAO_DAM',
      noiDung: `${assessment.conclusion}: ${assessment.assessmentNote} (lưu tạm trong mock; cần Backend xác nhận nơi lưu)`,
      thoiGian: assessment.assessedAt,
    });
    return createSuccessResponse(assessment, 'Ghi nhận thẩm định tài sản bảo đảm trong phiên mock.');
  }, options);
}

/**
 * POST /api/v1/lc-applications/:applicationId/condition-check
 */
export async function saveConditionCheck(requestId, input, { employeeId = 'NV001' } = {}, options = {}) {
  return simulateMockRequest(() => {
    const application = requireApplication(requestId);
    if (application.maTrangThai !== 'TT05') {
      throw createErrorResponse({ httpStatus: 409, code: 'CONFLICT', message: 'Hồ sơ chưa ở bước thẩm định điều kiện mở L/C.' });
    }
    const requiredFields = ['creditLimitCheck', 'depositRatioCheck', 'lcConditionsCheck', 'conclusion'];
    const missing = requiredFields.filter((field) => !(input[field] || '').trim());
    if (missing.length) {
      throw createErrorResponse({
        httpStatus: 422,
        code: 'VALIDATION_ERROR',
        message: 'Vui lòng hoàn tất các nội dung thẩm định.',
        details: missing.map((field) => ({ field, code: 'REQUIRED', message: 'Trường này không được để trống.' })),
      });
    }
    if (Number(application.tyLeKyQuyDeNghi) < 100 && !collateralAssessments.has(requestId)) {
      throw createErrorResponse({
        httpStatus: 409,
        code: 'BUSINESS_RULE_VIOLATION',
        message: 'Tỷ lệ ký quỹ dưới 100%: cần hoàn tất thẩm định tài sản bảo đảm trước khi trình duyệt.',
      });
    }
    if (Number(application.tyLeKyQuyDeNghi) < 100 && collateralAssessments.get(requestId)?.conclusion !== 'DAP_UNG') {
      throw createErrorResponse({
        httpStatus: 409,
        code: 'BUSINESS_RULE_VIOLATION',
        message: 'Tài sản bảo đảm chưa được kết luận đáp ứng; chưa thể hoàn tất thẩm định điều kiện.',
      });
    }
    const result = {
      creditLimitCheck: input.creditLimitCheck.trim(),
      depositRatioCheck: input.depositRatioCheck.trim(),
      lcConditionsCheck: input.lcConditionsCheck.trim(),
      conclusion: input.conclusion.trim(),
      note: (input.note || '').trim(),
      checkedAt: new Date().toISOString(),
      needsConfirmation: true,
    };
    conditionChecks.set(requestId, result);
    MOCK_LICH_SU_XU_LY.unshift({
      maLichSu: `LS${String(Date.now()).slice(-8)}`,
      maHoSoLC: requestId,
      maNV: employeeId,
      maKHDN: null,
      maTrangThaiCu: application.maTrangThai,
      maTrangThaiMoi: application.maTrangThai,
      hanhDong: 'THAM_DINH_DIEU_KIEN_MO_LC',
      noiDung: `${result.conclusion}: ${result.note || 'Hoàn tất thẩm định điều kiện mở L/C.'} (kết quả chi tiết lưu tạm trong mock)`,
      thoiGian: result.checkedAt,
    });
    return createSuccessResponse(result, 'Lưu kết quả thẩm định điều kiện thành công.');
  }, options);
}

/**
 * POST /api/v1/lc-applications/:applicationId/approvals
 */
export async function submitProposal(requestId, { opinion }, { employeeId = 'NV002' } = {}, options = {}) {
  return simulateMockRequest(() => {
    const application = requireApplication(requestId);
    if (application.maTrangThai !== 'TT05' || !conditionChecks.has(requestId)) {
      throw createErrorResponse({ httpStatus: 409, code: 'BUSINESS_RULE_VIOLATION', message: 'Cần hoàn tất thẩm định điều kiện trước khi trình phê duyệt.' });
    }
    if (Number(application.tyLeKyQuyDeNghi) < 100 && !collateralAssessments.has(requestId)) {
      throw createErrorResponse({ httpStatus: 409, code: 'BUSINESS_RULE_VIOLATION', message: 'Cần thẩm định tài sản bảo đảm khi tỷ lệ ký quỹ dưới 100%.' });
    }
    if (Number(application.tyLeKyQuyDeNghi) < 100 && collateralAssessments.get(requestId)?.conclusion !== 'DAP_UNG') {
      throw createErrorResponse({ httpStatus: 409, code: 'BUSINESS_RULE_VIOLATION', message: 'Tài sản bảo đảm chưa được kết luận đáp ứng.' });
    }
    if (conditionChecks.get(requestId)?.conclusion !== 'DAP_UNG') {
      throw createErrorResponse({ httpStatus: 409, code: 'BUSINESS_RULE_VIOLATION', message: 'Kết luận thẩm định điều kiện chưa đáp ứng; chưa thể trình phê duyệt.' });
    }
    if (!opinion.trim()) {
      throw createErrorResponse({
        httpStatus: 422,
        code: 'VALIDATION_ERROR',
        message: 'Ý kiến đề xuất không được để trống.',
        details: [{ field: 'opinion', code: 'REQUIRED', message: 'Vui lòng nhập ý kiến trình duyệt.' }],
      });
    }
    const approval = {
      maPheDuyet: `PD${String(MOCK_PHE_DUYET.length + 1).padStart(3, '0')}`,
      maHoSoLC: requestId,
      maNV: employeeId,
      capPheDuyet: 'NEEDS_CONFIRMATION',
      lanPheDuyet: MOCK_PHE_DUYET.filter((item) => item.maHoSoLC === requestId).length + 1,
      ketQua: 'CHO_XU_LY',
      ngayPheDuyet: null,
      yKien: opinion.trim(),
      lyDoTuChoi: null,
    };
    MOCK_PHE_DUYET.unshift(approval);
    appendHistory(application, {
      employeeId,
      action: 'TRINH_PHE_DUYET',
      content: approval.yKien,
      newStatus: 'TT06',
    });
    return createSuccessResponse(approval, 'Trình đề xuất mở L/C thành công.');
  }, options);
}

/**
 * POST /api/v1/lc-applications/:applicationId/approvals
 */
export async function decideApproval(requestId, { decision, opinion, rejectionReason }, { employeeId = 'NV003' } = {}, options = {}) {
  return simulateMockRequest(() => {
    const application = requireApplication(requestId);
    const latest = MOCK_PHE_DUYET
      .filter((item) => item.maHoSoLC === requestId)
      .sort((a, b) => b.lanPheDuyet - a.lanPheDuyet)[0];
    if (application.maTrangThai !== 'TT06' || !latest || latest.ketQua !== 'CHO_XU_LY') {
      throw createErrorResponse({ httpStatus: 409, code: 'CONFLICT', message: 'Hồ sơ không ở trạng thái chờ phê duyệt.' });
    }
    if (!['approve', 'reject'].includes(decision) || !opinion.trim() || (decision === 'reject' && !rejectionReason.trim())) {
      throw createErrorResponse({
        httpStatus: 422,
        code: 'VALIDATION_ERROR',
        message: 'Thông tin phê duyệt chưa hợp lệ.',
        details: [
          ...(!['approve', 'reject'].includes(decision) ? [{ field: 'decision', code: 'REQUIRED', message: 'Chọn phê duyệt hoặc từ chối.' }] : []),
          ...(!opinion.trim() ? [{ field: 'opinion', code: 'REQUIRED', message: 'Ý kiến phê duyệt không được để trống.' }] : []),
          ...(decision === 'reject' && !rejectionReason.trim() ? [{ field: 'rejectionReason', code: 'REQUIRED', message: 'Lý do từ chối không được để trống.' }] : []),
        ],
      });
    }
    latest.ketQua = decision === 'approve' ? 'PHE_DUYET' : 'TU_CHOI';
    latest.ngayPheDuyet = new Date().toISOString();
    latest.yKien = opinion.trim();
    latest.lyDoTuChoi = decision === 'reject' ? rejectionReason.trim() : null;
    appendHistory(application, {
      employeeId,
      action: decision === 'approve' ? 'PHE_DUYET_HO_SO' : 'TU_CHOI_HO_SO',
      content: decision === 'approve' ? latest.yKien : `${latest.lyDoTuChoi} — ${latest.yKien}`,
      newStatus: decision === 'approve' ? 'TT07' : 'TT09',
    });
    return createSuccessResponse(latest, decision === 'approve' ? 'Phê duyệt hồ sơ thành công.' : 'Từ chối hồ sơ thành công.');
  }, options);
}

/**
 * GET /api/v1/lc-applications/:applicationId/deposits and /fees
 */
export async function getPaymentRecords(requestId, options = {}) {
  return simulateMockRequest(() => {
    requireApplication(requestId);
    return createSuccessResponse({
      deposits: MOCK_KY_QUY.filter((item) => item.maHoSoLC === requestId),
      fees: MOCK_PHI_MO_LC.filter((item) => item.maHoSoLC === requestId),
    }, 'Lấy thông tin ký quỹ và phí mở L/C thành công.');
  }, options);
}

/**
 * POST /api/v1/lc-applications/:applicationId/deposits
 */
export async function createDeposit(requestId, input, options = {}) {
  return simulateMockRequest(() => {
    const application = requireApplication(requestId);
    if (application.maTrangThai !== 'TT07') {
      throw createErrorResponse({ httpStatus: 409, code: 'CONFLICT', message: 'Chỉ ghi nhận ký quỹ sau khi hồ sơ được phê duyệt.' });
    }
    const amount = Number(input.amount);
    if (!Number.isFinite(amount) || amount <= 0 || !input.currency || !input.paymentMethod.trim()) {
      throw createErrorResponse({
        httpStatus: 422,
        code: 'VALIDATION_ERROR',
        message: 'Thông tin ký quỹ chưa hợp lệ.',
        details: [
          ...(!Number.isFinite(amount) || amount <= 0 ? [{ field: 'amount', code: 'MUST_BE_POSITIVE', message: 'Số tiền phải lớn hơn 0.' }] : []),
          ...(!input.currency ? [{ field: 'currency', code: 'REQUIRED', message: 'Chọn loại tiền.' }] : []),
          ...(!input.paymentMethod.trim() ? [{ field: 'paymentMethod', code: 'REQUIRED', message: 'Nhập phương thức nộp.' }] : []),
        ],
      });
    }
    const record = {
      maKyQuy: `KQ${String(MOCK_KY_QUY.length + 1).padStart(3, '0')}`,
      maHoSoLC: requestId,
      soTienKyQuy: amount,
      loaiTien: input.currency,
      tyLeKyQuy: Number(input.depositRatio || application.tyLeKyQuyDeNghi),
      ngayNop: input.paidAt || null,
      phuongThucNop: input.paymentMethod.trim(),
      trangThai: input.paidAt ? 'DA_THU' : 'CHO_THU',
      ghiChu: (input.note || '').trim() || null,
    };
    MOCK_KY_QUY.unshift(record);
    return createSuccessResponse(record, 'Ghi nhận khoản ký quỹ thành công.');
  }, options);
}

/**
 * PATCH /api/v1/deposits/:depositId
 */
export async function updateDeposit(depositId, { status, paidAt, note }, options = {}) {
  return simulateMockRequest(() => {
    const record = MOCK_KY_QUY.find((item) => item.maKyQuy === depositId);
    if (!record) throw createErrorResponse({ httpStatus: 404, code: 'NOT_FOUND', message: 'Không tìm thấy khoản ký quỹ.' });
    if (status) record.trangThai = status;
    if (paidAt) record.ngayNop = paidAt;
    if (note !== undefined) record.ghiChu = note.trim() || null;
    return createSuccessResponse(record, 'Cập nhật khoản ký quỹ thành công.');
  }, options);
}

/**
 * POST /api/v1/lc-applications/:applicationId/fees
 */
export async function createFee(requestId, input, options = {}) {
  return simulateMockRequest(() => {
    const application = requireApplication(requestId);
    if (application.maTrangThai !== 'TT07') {
      throw createErrorResponse({ httpStatus: 409, code: 'CONFLICT', message: 'Chỉ ghi nhận phí sau khi hồ sơ được phê duyệt.' });
    }
    const amount = Number(input.amount);
    if (!input.feeType.trim() || !Number.isFinite(amount) || amount <= 0 || !input.currency) {
      throw createErrorResponse({
        httpStatus: 422,
        code: 'VALIDATION_ERROR',
        message: 'Thông tin phí chưa hợp lệ.',
        details: [
          ...(!input.feeType.trim() ? [{ field: 'feeType', code: 'REQUIRED', message: 'Nhập loại phí.' }] : []),
          ...(!Number.isFinite(amount) || amount <= 0 ? [{ field: 'amount', code: 'MUST_BE_POSITIVE', message: 'Số tiền phải lớn hơn 0.' }] : []),
          ...(!input.currency ? [{ field: 'currency', code: 'REQUIRED', message: 'Chọn loại tiền.' }] : []),
        ],
      });
    }
    const record = {
      maPhi: `PHI${String(MOCK_PHI_MO_LC.length + 1).padStart(3, '0')}`,
      maHoSoLC: requestId,
      loaiPhi: input.feeType.trim(),
      soTien: amount,
      loaiTien: input.currency,
      ngayThu: input.collectedAt || null,
      trangThaiThu: input.collectedAt ? 'DA_THU' : 'CHUA_THU',
      ghiChu: (input.note || '').trim() || null,
    };
    MOCK_PHI_MO_LC.unshift(record);
    return createSuccessResponse(record, 'Ghi nhận phí mở L/C thành công.');
  }, options);
}

/**
 * PATCH /api/v1/fees/:feeId
 */
export async function updateFee(feeId, { status, collectedAt, note }, options = {}) {
  return simulateMockRequest(() => {
    const record = MOCK_PHI_MO_LC.find((item) => item.maPhi === feeId);
    if (!record) throw createErrorResponse({ httpStatus: 404, code: 'NOT_FOUND', message: 'Không tìm thấy khoản phí.' });
    if (status) record.trangThaiThu = status;
    if (collectedAt) record.ngayThu = collectedAt;
    if (note !== undefined) record.ghiChu = note.trim() || null;
    return createSuccessResponse(record, 'Cập nhật khoản phí thành công.');
  }, options);
}

export function getLetterDraft(requestId) {
  const existing = letterDrafts.get(requestId);
  if (existing) return existing;
  const application = requireApplication(requestId);
  const letter = MOCK_THU_TIN_DUNG.find((item) => item.maHoSoLC === requestId);
  const draft = letter ? { ...letter } : {
    maHoSoLC: requestId,
    soLC: '',
    quyTacApDung: '',
    ngayPhatHanh: '',
    ngayHetHan: '',
    noiHetHan: '',
    soTien: application.soTienDeNghi,
    loaiTien: application.loaiTien,
    dungSaiSoTien: '',
    gioiHanTienToiDa: '',
    soTienBoSung: '',
    dieuKhoanThanhToan: '',
    nguoiBiKyPhat: '',
    chiTietThanhToanHonHop: '',
    chiTietTraCham: '',
    choPhepGiaoHangTungPhan: false,
    choPhepChuyenTai: false,
    diaDiemNhanHang: '',
    cangXepHang: '',
    cangDoHang: '',
    diaDiemGiaoHang: '',
    ngayGiaoHangMuonNhat: '',
    thoiHanGiaoHang: '',
    moTaHangHoa: application.moTaHangHoa,
    chungTuYeuCau: '',
    dieuKienBoSungKhac: '',
    thoiHanXuatTrinh: '',
    phanBoChiPhi: '',
    huongDanNganHang: '',
    thongTinGuiNhan: '',
    ghiChu: '',
    participatingBanks: [],
  };
  letterDrafts.set(requestId, draft);
  return draft;
}

/**
 * POST /api/v1/lc-applications/:applicationId/letter-of-credit/validate-draft
 * PUT draft persistence is not assumed; this stores only volatile mock state.
 */
export async function validateAndSaveLetterDraft(requestId, draftInput, options = {}) {
  return simulateMockRequest(() => {
    const application = requireApplication(requestId);
    if (application.maTrangThai !== 'TT07') {
      throw createErrorResponse({ httpStatus: 409, code: 'CONFLICT', message: 'Chỉ hồ sơ đã được phê duyệt mới được soạn thư tín dụng.' });
    }
    const required = ['quyTacApDung', 'ngayHetHan', 'noiHetHan', 'dieuKhoanThanhToan', 'moTaHangHoa', 'chungTuYeuCau'];
    const details = required
      .filter((key) => !(draftInput[key] || '').trim())
      .map((field) => ({ field, code: 'REQUIRED', message: 'Trường này cần được điền trước khi kiểm tra.' }));
    if (!draftInput.participatingBanks?.length) {
      details.push({ field: 'participatingBanks', code: 'REQUIRED', message: 'Cần khai báo ít nhất một ngân hàng tham gia.' });
    }
    for (const [index, bank] of (draftInput.participatingBanks || []).entries()) {
      if (!MOCK_NGAN_HANG_LIEN_QUAN.some((item) => item.maNganHang === bank.bankId)) {
        details.push({ field: 'participatingBanks', code: 'INVALID_REFERENCE', message: `Ngân hàng tham gia thứ ${index + 1} không hợp lệ.` });
      }
      if (!(bank.bankRole || '').trim() || !(bank.executionMethod || '').trim()) {
        details.push({ field: 'participatingBanks', code: 'REQUIRED', message: `Vui lòng nhập vai trò và phương thức cho ngân hàng tham gia thứ ${index + 1}.` });
      }
    }
    if (draftInput.ngayPhatHanh && draftInput.ngayHetHan && draftInput.ngayHetHan < draftInput.ngayPhatHanh) {
      details.push({ field: 'ngayHetHan', code: 'INVALID_DATE_RANGE', message: 'Ngày hết hạn phải bằng hoặc sau ngày phát hành.' });
    }
    if (details.length) {
      throw createErrorResponse({ httpStatus: 422, code: 'VALIDATION_ERROR', message: 'Nội dung thư tín dụng chưa hợp lệ.', details });
    }
    const saved = {
      ...draftInput,
      maHoSoLC: requestId,
      soTien: application.soTienDeNghi,
      loaiTien: application.loaiTien,
      __validatedAt: new Date().toISOString(),
    };
    letterDrafts.set(requestId, saved);
    return createSuccessResponse({
      draft: saved,
      validation: { valid: true, errors: [] },
      persistence: 'volatile-mock',
      needsConfirmation: true,
    }, 'Kiểm tra nội dung LC thành công. Bản nháp chỉ được giữ trong phiên mock.');
  }, options);
}

/**
 * GET /api/v1/lc-applications/:applicationId/issuance-readiness
 */
export async function getIssuanceReadiness(requestId, options = {}) {
  return simulateMockRequest(() => {
    const application = requireApplication(requestId);
    const deposits = MOCK_KY_QUY.filter((item) => item.maHoSoLC === requestId);
    const fees = MOCK_PHI_MO_LC.filter((item) => item.maHoSoLC === requestId);
    const requiredDeposit = application.soTienDeNghi * Number(application.tyLeKyQuyDeNghi || 0) / 100;
    const collectedDeposit = deposits
      .filter((item) => item.trangThai === 'DA_THU' && item.loaiTien === application.loaiTien)
      .reduce((sum, item) => sum + item.soTienKyQuy, 0);
    const unpaidFees = fees.filter((item) => item.trangThaiThu !== 'DA_THU');
    const draft = getLetterDraft(requestId);
    const banks = draft.participatingBanks || [];
    const collateralRequired = Number(application.tyLeKyQuyDeNghi) < 100;
    const conditionCheck = conditionChecks.get(requestId);
    const collateralAssessment = collateralAssessments.get(requestId);
    const checks = [
      { key: 'approval', label: 'Hồ sơ đã được phê duyệt', passed: application.maTrangThai === 'TT07' || application.maTrangThai === 'TT08' },
      { key: 'conditions', label: 'Thẩm định điều kiện mở L/C đạt yêu cầu', passed: conditionCheck?.conclusion === 'DAP_UNG' },
      { key: 'collateral', label: 'Điều kiện thẩm định tài sản bảo đảm', passed: !collateralRequired || collateralAssessment?.conclusion === 'DAP_UNG' },
      { key: 'deposit', label: `Đã thu đủ ký quỹ (${requiredDeposit} ${application.loaiTien})`, passed: collectedDeposit >= requiredDeposit },
      { key: 'fees', label: 'Đã thu các khoản phí đã ghi nhận', passed: fees.length > 0 && unpaidFees.length === 0 },
      { key: 'letter', label: 'Nội dung LC đã kiểm tra', passed: Boolean(draft.__validatedAt) },
      { key: 'banks', label: 'Đã khai báo ngân hàng tham gia', passed: banks.length > 0 },
      { key: 'notIssued', label: 'Chưa có L/C phát hành cho hồ sơ', passed: !MOCK_THU_TIN_DUNG.some((item) => item.maHoSoLC === requestId) },
    ];
    return createSuccessResponse({
      requestId,
      ready: checks.every((check) => check.passed),
      checks,
      requiredDeposit,
      collectedDeposit,
      currency: application.loaiTien,
      needsConfirmation: true,
    }, 'Kiểm tra điều kiện phát hành L/C thành công.');
  }, options);
}

/**
 * POST /api/v1/lc-applications/:applicationId/issue
 * Creates mock THUTINDUNG and THAMGIANNGANHANGLC rows; no SWIFT/payment is sent.
 */
export async function issueLetterOfCredit(requestId, { confirm }, { employeeId = 'NV001' } = {}, options = {}) {
  return simulateMockRequest(() => {
    const application = requireApplication(requestId);
    if (!confirm) {
      throw createErrorResponse({ httpStatus: 422, code: 'VALIDATION_ERROR', message: 'Cần xác nhận phát hành mô phỏng.' });
    }
    const deposits = MOCK_KY_QUY.filter((item) => item.maHoSoLC === requestId);
    const fees = MOCK_PHI_MO_LC.filter((item) => item.maHoSoLC === requestId);
    const draft = getLetterDraft(requestId);
    const requiredDeposit = application.soTienDeNghi * Number(application.tyLeKyQuyDeNghi || 0) / 100;
    const collectedDeposit = deposits
      .filter((item) => item.trangThai === 'DA_THU' && item.loaiTien === application.loaiTien)
      .reduce((sum, item) => sum + item.soTienKyQuy, 0);
    const ready = application.maTrangThai === 'TT07' &&
      conditionChecks.get(requestId)?.conclusion === 'DAP_UNG' &&
      (Number(application.tyLeKyQuyDeNghi) >= 100 || collateralAssessments.get(requestId)?.conclusion === 'DAP_UNG') &&
      collectedDeposit >= requiredDeposit &&
      fees.length > 0 && fees.every((item) => item.trangThaiThu === 'DA_THU') &&
      draft.__validatedAt &&
      draft.participatingBanks?.length &&
      !MOCK_THU_TIN_DUNG.some((item) => item.maHoSoLC === requestId);
    if (!ready) {
      throw createErrorResponse({ httpStatus: 409, code: 'BUSINESS_RULE_VIOLATION', message: 'Chưa đáp ứng đủ điều kiện phát hành. Hãy xem checklist trước phát hành.' });
    }
    const issueDate = new Date().toISOString().slice(0, 10);
    const letter = {
      maThuTinDung: `TTD${String(MOCK_THU_TIN_DUNG.length + 1).padStart(3, '0')}`,
      maHoSoLC: requestId,
      ...Object.fromEntries(Object.entries(draft).filter(([key]) =>
        !['participatingBanks', '__validatedAt', 'maHoSoLC'].includes(key)
      )),
      soLC: `MOCK-${requestId}`,
      ngayPhatHanh: issueDate,
      ngayTao: new Date().toISOString(),
      ghiChu: `${draft.ghiChu || ''}${draft.ghiChu ? ' ' : ''}Phát hành mô phỏng trên Frontend; không gửi SWIFT.`,
    };
    MOCK_THU_TIN_DUNG.unshift(letter);
    for (const bank of draft.participatingBanks) {
      MOCK_THAM_GIA_NGAN_HANG_LC.push({
        maThuTinDung: letter.maThuTinDung,
        maNganHang: bank.bankId,
        vaiTroNganHang: bank.bankRole,
        phuongThucThucHien: bank.executionMethod,
      });
    }
    appendHistory(application, {
      employeeId,
      action: 'PHAT_HANH_LC_MO_PHONG',
      content: `Tạo thư tín dụng mô phỏng ${letter.soLC}; không phát điện SWIFT và không thực hiện thanh toán.`,
      newStatus: 'TT08',
    });
    return createSuccessResponse({ letterOfCredit: letter, participatingBanks: draft.participatingBanks }, 'Phát hành L/C mô phỏng thành công.');
  }, options);
}

export function getMasterOptions() {
  return {
    statuses: MOCK_TRANG_THAI,
    lcTypes: MOCK_LOAI_LC,
    documentTypes: MOCK_LOAI_CHUNG_TU,
    customers: MOCK_KHACH_HANG_DN,
    beneficiaries: MOCK_BEN_THU_HUONG,
    banks: MOCK_NGAN_HANG_LIEN_QUAN,
    employees: MOCK_NHAN_VIEN,
    creditLimits: MOCK_HAN_MUC,
  };
}
