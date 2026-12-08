/**
 * Service quản lý Yêu cầu mở L/C (Stage 2 - Khách hàng doanh nghiệp).
 * Toàn bộ dữ liệu lấy từ Mock Database (in-memory), không dùng localStorage làm Database.
 * Cấu trúc Response khớp 100% với đặc tả API trong README.md.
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
  MOCK_NHAN_VIEN,
  MOCK_PHE_DUYET,
  MOCK_PHI_MO_LC,
  MOCK_THU_TIN_DUNG,
  MOCK_TRANG_THAI,
  MOCK_YEU_CAU_BO_SUNG,
} from '../mocks/db.mock.js';
import { createErrorResponse, createSuccessResponse, simulateMockRequest } from './api-client.js';

export function mapLcRecord(item) {
  const customer = MOCK_KHACH_HANG_DN.find((c) => c.maKHDN === item.maKHDN);
  const beneficiary = MOCK_BEN_THU_HUONG.find((b) => b.maBTH === item.maBTH);
  const lcType = MOCK_LOAI_LC.find((t) => t.maLoaiLC === item.maLoaiLC);
  const status = MOCK_TRANG_THAI.find((s) => s.maTrangThai === item.maTrangThai);
  const creditLimit = MOCK_HAN_MUC.find((h) => h.maHanMuc === item.maHanMuc);
  const officer = MOCK_NHAN_VIEN.find((n) => n.maNV === item.maNVPhuTrach);

  return {
    requestId: item.maHoSoLC,
    customerId: item.maKHDN,
    customerName: customer ? customer.tenDoanhNghiep : item.maKHDN,
    beneficiaryId: item.maBTH,
    beneficiaryName: beneficiary ? beneficiary.tenBenThuHuong : item.maBTH,
    beneficiaryCountry: beneficiary ? beneficiary.quocGia : '—',
    beneficiaryBank: beneficiary ? beneficiary.tenNganHangThuHuong : '—',
    beneficiarySwift: beneficiary ? beneficiary.maSWIFTNganHang : '—',
    lcTypeId: item.maLoaiLC,
    lcTypeName: lcType ? lcType.tenLoaiLC : item.maLoaiLC,
    statusId: item.maTrangThai,
    statusName: status ? status.tenTrangThai : item.maTrangThai,
    creditLimitId: item.maHanMuc,
    creditLimitAmount: creditLimit ? creditLimit.soTienHanMuc : null,
    creditLimitCurrency: creditLimit ? creditLimit.loaiTien : item.loaiTien,
    creditLimitCondition: creditLimit ? creditLimit.dieuKienKyQuy : null,
    assignedOfficerId: item.maNVPhuTrach,
    assignedOfficerName: officer ? officer.hoTen : 'Chưa phân công',
    contractNumber: item.soHopDongNgoaiThuong,
    contractSigningDate: item.ngayKyHopDong,
    importPurpose: item.mucDichNhapKhau,
    goodsDescription: item.moTaHangHoa,
    requestedAmount: item.soTienDeNghi,
    currency: item.loaiTien,
    requestedDepositRate: item.tyLeKyQuyDeNghi,
    createdAt: item.ngayTao,
    submittedAt: item.ngayNop,
    note: item.ghiChu,
  };
}

function validateLcPayload(payload, customerId) {
  const details = [];
  const beneficiaryExists = MOCK_BEN_THU_HUONG.some((b) => b.maBTH === payload.beneficiaryId);
  if (!payload.beneficiaryId || !beneficiaryExists) {
    details.push({ field: 'beneficiaryId', code: 'REQUIRED', message: 'Vui lòng chọn bên thụ hưởng hợp lệ.' });
  }

  const lcTypeExists = MOCK_LOAI_LC.some((t) => t.maLoaiLC === payload.lcTypeId);
  if (!payload.lcTypeId || !lcTypeExists) {
    details.push({ field: 'lcTypeId', code: 'REQUIRED', message: 'Vui lòng chọn loại L/C.' });
  }

  if (payload.creditLimitId) {
    const limit = MOCK_HAN_MUC.find((h) => h.maHanMuc === payload.creditLimitId && h.maKHDN === customerId);
    if (!limit) {
      details.push({ field: 'creditLimitId', code: 'INVALID_REFERENCE', message: 'Hạn mức không thuộc doanh nghiệp hiện tại.' });
    }
  }

  if (!payload.contractNumber || !payload.contractNumber.trim()) {
    details.push({ field: 'contractNumber', code: 'REQUIRED', message: 'Số hợp đồng ngoại thương không được để trống.' });
  }

  if (!payload.contractSigningDate) {
    details.push({ field: 'contractSigningDate', code: 'REQUIRED', message: 'Ngày ký hợp đồng không được để trống.' });
  }

  if (!payload.importPurpose || payload.importPurpose.trim().length < 5) {
    details.push({ field: 'importPurpose', code: 'MIN_LENGTH', message: 'Mục đích nhập khẩu phải có ít nhất 5 ký tự.' });
  }

  if (!payload.goodsDescription || payload.goodsDescription.trim().length < 5) {
    details.push({ field: 'goodsDescription', code: 'MIN_LENGTH', message: 'Mô tả hàng hóa phải có ít nhất 5 ký tự.' });
  }

  const amount = Number(payload.requestedAmount);
  if (Number.isNaN(amount) || amount <= 0) {
    details.push({ field: 'requestedAmount', code: 'MUST_BE_POSITIVE', message: 'Số tiền đề nghị mở L/C phải lớn hơn 0.' });
  }

  if (!['USD', 'EUR', 'VND', 'JPY'].includes(payload.currency)) {
    details.push({ field: 'currency', code: 'INVALID_ENUM', message: 'Loại tiền tệ không được hỗ trợ.' });
  }

  const rate = Number(payload.requestedDepositRate);
  if (Number.isNaN(rate) || rate < 0 || rate > 100) {
    details.push({ field: 'requestedDepositRate', code: 'OUT_OF_RANGE', message: 'Tỷ lệ ký quỹ đề nghị phải nằm trong khoảng 0% đến 100%.' });
  }

  return details;
}

/**
 * Mock aggregation of GET /api/v1/lc-types, /customers/me, /beneficiaries,
 * /document-types and /credit-limits for the create-request form.
 */
export async function getCreateOptions({ customerId = 'KHDN001' } = {}, options = {}) {
  return simulateMockRequest(() => {
    const limits = MOCK_HAN_MUC.filter((h) => h.maKHDN === customerId).map((h) => ({
      creditLimitId: h.maHanMuc,
      amount: h.soTienHanMuc,
      currency: h.loaiTien,
      validFrom: h.ngayHieuLuc,
      validTo: h.ngayHetHan,
      depositCondition: h.dieuKienKyQuy,
      status: h.trangThaiHanMuc,
    }));

    return createSuccessResponse(
      {
        lcTypes: MOCK_LOAI_LC.map((t) => ({
          lcTypeId: t.maLoaiLC,
          name: t.tenLoaiLC,
          description: t.moTa,
        })),
        beneficiaries: MOCK_BEN_THU_HUONG.map((b) => ({
          beneficiaryId: b.maBTH,
          name: b.tenBenThuHuong,
          address: b.diaChi,
          country: b.quocGia,
          accountNumber: b.soTaiKhoan,
          bankName: b.tenNganHangThuHuong,
          swiftCode: b.maSWIFTNganHang,
        })),
        creditLimits: limits,
        currencies: ['USD', 'EUR', 'VND', 'JPY'],
      },
      'Lấy dữ liệu khởi tạo biểu mẫu thành công.'
    );
  }, options);
}

/**
 * GET /api/v1/lc-applications
 */
export async function getLcRequests(
  { customerId = 'KHDN001', search = '', statusId = 'ALL', currency = 'ALL', page = 1, pageSize = 8 } = {},
  options = {}
) {
  return simulateMockRequest(() => {
    const ownItems = MOCK_HO_SO_LC.filter((h) => h.maKHDN === customerId).map(mapLcRecord);

    if (options.simulateEmpty) {
      return createSuccessResponse(
        { statuses: MOCK_TRANG_THAI, items: [] },
        'Lấy danh sách hồ sơ L/C thành công.',
        { page: 1, pageSize, totalItems: 0, totalPages: 0 }
      );
    }

    const q = search.trim().toLowerCase();
    const filtered = ownItems.filter((item) => {
      if (statusId && statusId !== 'ALL' && item.statusId !== statusId) return false;
      if (currency && currency !== 'ALL' && item.currency !== currency) return false;
      if (!q) return true;
      return [
        item.requestId,
        item.beneficiaryName,
        item.contractNumber,
        item.goodsDescription,
        item.importPurpose,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });

    const totalItems = filtered.length;
    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / pageSize);
    const safePage = totalPages === 0 ? 1 : Math.min(Math.max(1, Number(page) || 1), totalPages);
    const start = (safePage - 1) * pageSize;

    return createSuccessResponse(
      {
        statuses: MOCK_TRANG_THAI,
        items: filtered.slice(start, start + pageSize),
      },
      'Lấy danh sách hồ sơ L/C thành công.',
      { page: safePage, pageSize, totalItems, totalPages }
    );
  }, options);
}

/**
 * GET /api/v1/lc-applications/{applicationId}
 */
export async function getLcRequestById(requestId, { customerId = 'KHDN001' } = {}, options = {}) {
  return simulateMockRequest(() => {
    const raw = MOCK_HO_SO_LC.find((h) => h.maHoSoLC === requestId);
    if (!raw) {
      throw createErrorResponse({
        httpStatus: 404,
        code: 'NOT_FOUND',
        message: 'Không tìm thấy hồ sơ mở L/C yêu cầu.',
      });
    }
    if (customerId && raw.maKHDN !== customerId) {
      throw createErrorResponse({
        httpStatus: 403,
        code: 'FORBIDDEN',
        message: 'Bạn không có quyền truy cập hồ sơ của doanh nghiệp khác.',
      });
    }

    const documents = MOCK_CHUNG_TU.filter((d) => d.maHoSoLC === requestId).map((d) => {
      const docType = MOCK_LOAI_CHUNG_TU.find((t) => t.maLoaiChungTu === d.maLoaiChungTu);
      return {
        documentId: d.maChungTu,
        requestId: d.maHoSoLC,
        documentTypeId: d.maLoaiChungTu,
        documentTypeName: docType ? docType.tenLoaiChungTu : d.maLoaiChungTu,
        isMandatory: docType ? docType.batBuoc : false,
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

    const supplements = MOCK_YEU_CAU_BO_SUNG.filter((y) => y.maHoSoLC === requestId).map((y) => {
      const staff = MOCK_NHAN_VIEN.find((n) => n.maNV === y.maNV);
      return {
        supplementId: y.maYeuCauBS,
        requestId: y.maHoSoLC,
        officerId: y.maNV,
        officerName: staff ? staff.hoTen : y.maNV,
        requestedAt: y.ngayYeuCau,
        requestContent: y.noiDungYeuCau,
        dueDate: y.hanBoSung,
        respondedAt: y.ngayPhanHoi,
        responseContent: y.noiDungPhanHoi,
        responseStatus: y.trangThaiPhanHoi,
      };
    });

    const history = MOCK_LICH_SU_XU_LY.filter((l) => l.maHoSoLC === requestId)
      .slice()
      .sort((a, b) => new Date(b.thoiGian) - new Date(a.thoiGian))
      .map((l) => {
        const staff = MOCK_NHAN_VIEN.find((n) => n.maNV === l.maNV);
        const cust = MOCK_KHACH_HANG_DN.find((c) => c.maKHDN === l.maKHDN);
        const oldS = MOCK_TRANG_THAI.find((s) => s.maTrangThai === l.maTrangThaiCu);
        const newS = MOCK_TRANG_THAI.find((s) => s.maTrangThai === l.maTrangThaiMoi);
        return {
          historyId: l.maLichSu,
          action: l.hanhDong,
          content: l.noiDung,
          timestamp: l.thoiGian,
          actorDisplay: staff ? staff.hoTen : cust ? cust.tenDoanhNghiep : 'Hệ thống',
          oldStatusName: oldS ? oldS.tenTrangThai : null,
          newStatusName: newS ? newS.tenTrangThai : l.maTrangThaiMoi,
        };
      });

    const approvals = MOCK_PHE_DUYET.filter((p) => p.maHoSoLC === requestId);
    const deposits = MOCK_KY_QUY.filter((k) => k.maHoSoLC === requestId);
    const fees = MOCK_PHI_MO_LC.filter((f) => f.maHoSoLC === requestId);
    const letterOfCredit = MOCK_THU_TIN_DUNG.find((t) => t.maHoSoLC === requestId) || null;

    return createSuccessResponse(
      {
        request: mapLcRecord(raw),
        statusWorkflow: MOCK_TRANG_THAI,
        documentTypes: MOCK_LOAI_CHUNG_TU,
        documents,
        supplements,
        history,
        approvals,
        deposits,
        fees,
        letterOfCredit,
      },
      'Lấy chi tiết hồ sơ mở L/C thành công.'
    );
  }, options);
}

/**
 * POST /api/v1/lc-applications
 */
export async function createLcRequest(payload, { customerId = 'KHDN001' } = {}, options = {}) {
  return simulateMockRequest(() => {
    const details = validateLcPayload(payload, customerId);
    if (details.length > 0) {
      throw createErrorResponse({
        httpStatus: 422,
        code: 'VALIDATION_ERROR',
        message: 'Dữ liệu yêu cầu mở L/C chưa hợp lệ.',
        details,
      });
    }

    const nextSeq = String(MOCK_HO_SO_LC.length + 1).padStart(3, '0');
    const newId = `HS-LC-2026-${nextSeq}`;
    const nowIso = new Date().toISOString();

    const newRecord = {
      maHoSoLC: newId,
      maKHDN: customerId,
      maBTH: payload.beneficiaryId,
      maLoaiLC: payload.lcTypeId,
      maTrangThai: 'TT01',
      maHanMuc: payload.creditLimitId || null,
      maNVPhuTrach: null,
      soHopDongNgoaiThuong: payload.contractNumber.trim(),
      ngayKyHopDong: payload.contractSigningDate,
      mucDichNhapKhau: payload.importPurpose.trim(),
      moTaHangHoa: payload.goodsDescription.trim(),
      soTienDeNghi: Number(payload.requestedAmount),
      loaiTien: payload.currency,
      tyLeKyQuyDeNghi: Number(payload.requestedDepositRate),
      ngayTao: nowIso,
      ngayNop: null,
      ghiChu: payload.note ? payload.note.trim() : null,
    };

    MOCK_HO_SO_LC.unshift(newRecord);
    MOCK_LICH_SU_XU_LY.unshift({
      maLichSu: `LS${String(MOCK_LICH_SU_XU_LY.length + 1).padStart(3, '0')}`,
      maHoSoLC: newId,
      maNV: null,
      maKHDN: customerId,
      maTrangThaiCu: null,
      maTrangThaiMoi: 'TT01',
      hanhDong: 'TAO_BAN_NHAP',
      noiDung: 'Khách hàng doanh nghiệp khởi tạo bản nháp hồ sơ mở L/C.',
      thoiGian: nowIso,
    });

    return createSuccessResponse(
      {
        requestId: newId,
        status: { id: 'TT01', name: 'Nháp' },
        createdAt: nowIso,
      },
      'Tạo yêu cầu mở L/C (bản nháp) thành công.'
    );
  }, options);
}

/**
 * PATCH /api/v1/lc-applications/{applicationId}
 */
export async function updateLcRequest(requestId, payload, { customerId = 'KHDN001' } = {}, options = {}) {
  return simulateMockRequest(() => {
    const raw = MOCK_HO_SO_LC.find((h) => h.maHoSoLC === requestId);
    if (!raw) {
      throw createErrorResponse({ httpStatus: 404, code: 'NOT_FOUND', message: 'Không tìm thấy hồ sơ mở L/C.' });
    }
    if (raw.maKHDN !== customerId) {
      throw createErrorResponse({ httpStatus: 403, code: 'FORBIDDEN', message: 'Bạn không có quyền chỉnh sửa hồ sơ này.' });
    }
    if (!['TT01', 'TT04'].includes(raw.maTrangThai)) {
      throw createErrorResponse({
        httpStatus: 409,
        code: 'CONFLICT',
        message: 'Chỉ được chỉnh sửa hồ sơ khi đang ở trạng thái Nháp hoặc Yêu cầu bổ sung.',
      });
    }

    const details = validateLcPayload(payload, customerId);
    if (details.length > 0) {
      throw createErrorResponse({
        httpStatus: 422,
        code: 'VALIDATION_ERROR',
        message: 'Dữ liệu cập nhật chưa hợp lệ.',
        details,
      });
    }

    raw.maBTH = payload.beneficiaryId;
    raw.maLoaiLC = payload.lcTypeId;
    raw.maHanMuc = payload.creditLimitId || null;
    raw.soHopDongNgoaiThuong = payload.contractNumber.trim();
    raw.ngayKyHopDong = payload.contractSigningDate;
    raw.mucDichNhapKhau = payload.importPurpose.trim();
    raw.moTaHangHoa = payload.goodsDescription.trim();
    raw.soTienDeNghi = Number(payload.requestedAmount);
    raw.loaiTien = payload.currency;
    raw.tyLeKyQuyDeNghi = Number(payload.requestedDepositRate);
    raw.ghiChu = payload.note ? payload.note.trim() : null;

    return createSuccessResponse(mapLcRecord(raw), 'Cập nhật hồ sơ mở L/C thành công.');
  }, options);
}

/**
 * POST /api/v1/lc-applications/{applicationId}/submit
 */
export async function submitLcRequest(requestId, { customerId = 'KHDN001' } = {}, options = {}) {
  return simulateMockRequest(() => {
    const raw = MOCK_HO_SO_LC.find((h) => h.maHoSoLC === requestId);
    if (!raw) {
      throw createErrorResponse({ httpStatus: 404, code: 'NOT_FOUND', message: 'Không tìm thấy hồ sơ mở L/C.' });
    }
    if (raw.maKHDN !== customerId) {
      throw createErrorResponse({ httpStatus: 403, code: 'FORBIDDEN', message: 'Bạn không có quyền nộp hồ sơ này.' });
    }
    if (raw.maTrangThai !== 'TT01') {
      throw createErrorResponse({
        httpStatus: 409,
        code: 'CONFLICT',
        message: 'Chỉ hồ sơ ở trạng thái Nháp mới có thể thực hiện nộp lên ngân hàng.',
      });
    }

    const attachedTypes = new Set(
      MOCK_CHUNG_TU.filter((d) => d.maHoSoLC === requestId).map((d) => d.maLoaiChungTu)
    );
    const missingMandatory = MOCK_LOAI_CHUNG_TU.filter((t) => t.batBuoc && !attachedTypes.has(t.maLoaiChungTu));
    if (missingMandatory.length > 0) {
      throw createErrorResponse({
        httpStatus: 422,
        code: 'BUSINESS_RULE_VIOLATION',
        message: `Hồ sơ cần tải lên đủ chứng từ bắt buộc trước khi nộp: ${missingMandatory
          .map((m) => m.tenLoaiChungTu)
          .join(', ')}.`,
      });
    }

    const nowIso = new Date().toISOString();
    raw.maTrangThai = 'TT02';
    raw.ngayNop = nowIso;

    MOCK_LICH_SU_XU_LY.unshift({
      maLichSu: `LS${String(MOCK_LICH_SU_XU_LY.length + 1).padStart(3, '0')}`,
      maHoSoLC: requestId,
      maNV: null,
      maKHDN: customerId,
      maTrangThaiCu: 'TT01',
      maTrangThaiMoi: 'TT02',
      hanhDong: 'NOP_HO_SO',
      noiDung: 'Khách hàng doanh nghiệp chính thức nộp hồ sơ mở L/C lên ngân hàng.',
      thoiGian: nowIso,
    });

    return createSuccessResponse(
      {
        requestId,
        status: { id: 'TT02', name: 'Đã nộp – Chờ tiếp nhận' },
        submittedAt: nowIso,
      },
      'Nộp hồ sơ mở L/C lên ngân hàng thành công.'
    );
  }, options);
}
