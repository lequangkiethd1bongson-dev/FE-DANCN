/**
 * Mock services for reporting, notification aggregation and the approved
 * organization/master-data/customer tables. No extra DB entities are modeled.
 */

import {
  MOCK_BEN_THU_HUONG,
  MOCK_BO_PHAN,
  MOCK_HAN_MUC,
  MOCK_HO_SO_LC,
  MOCK_KHACH_HANG_DN,
  MOCK_LICH_SU_XU_LY,
  MOCK_LOAI_CHUNG_TU,
  MOCK_LOAI_LC,
  MOCK_NGAN_HANG_LIEN_QUAN,
  MOCK_NHAN_VIEN,
  MOCK_PHI_MO_LC,
  MOCK_PHE_DUYET,
  MOCK_KY_QUY,
  MOCK_THU_TIN_DUNG,
  MOCK_TRANG_THAI,
  MOCK_VAI_TRO,
  MOCK_YEU_CAU_BO_SUNG,
} from '../mocks/db.mock.js';
import { createErrorResponse, createSuccessResponse, simulateMockRequest } from './api-client.js';
import { listApplications } from './workflow.service.js';

const tables = {
  employees: MOCK_NHAN_VIEN,
  departments: MOCK_BO_PHAN,
  roles: MOCK_VAI_TRO,
  documentTypes: MOCK_LOAI_CHUNG_TU,
  statuses: MOCK_TRANG_THAI,
  lcTypes: MOCK_LOAI_LC,
  customers: MOCK_KHACH_HANG_DN,
  beneficiaries: MOCK_BEN_THU_HUONG,
  banks: MOCK_NGAN_HANG_LIEN_QUAN,
  creditLimits: MOCK_HAN_MUC,
};

const primaryKeys = {
  employees: ['maNV', 'NV'],
  departments: ['maBoPhan', 'BP'],
  roles: ['maVaiTro', 'VT'],
  documentTypes: ['maLoaiChungTu', 'LCT'],
  statuses: ['maTrangThai', 'TT'],
  lcTypes: ['maLoaiLC', 'LC'],
  customers: ['maKHDN', 'KHDN'],
  beneficiaries: ['maBTH', 'BTH'],
  banks: ['maNganHang', 'NH'],
  creditLimits: ['maHanMuc', 'HM'],
};

function getTable(resource) {
  const table = tables[resource];
  if (!table) throw createErrorResponse({ httpStatus: 404, code: 'NOT_FOUND', message: 'Không tìm thấy danh mục yêu cầu.' });
  return table;
}

function nextKey(resource) {
  const [field, prefix] = primaryKeys[resource];
  return `${prefix}${String(getTable(resource).length + 1).padStart(3, '0')}`;
}

function validateRecord(resource, input) {
  const rules = {
    employees: [['hoTen', 'Họ tên'], ['email', 'Email'], ['maBoPhan', 'Bộ phận'], ['maVaiTro', 'Vai trò']],
    departments: [['tenBoPhan', 'Tên bộ phận']],
    roles: [['tenVaiTro', 'Tên vai trò']],
    documentTypes: [['tenLoaiChungTu', 'Tên loại chứng từ'], ['nhomChungTu', 'Nhóm chứng từ']],
    statuses: [['tenTrangThai', 'Tên trạng thái'], ['nhomTrangThai', 'Nhóm trạng thái']],
    lcTypes: [['tenLoaiLC', 'Tên loại L/C']],
    customers: [['tenDoanhNghiep', 'Tên doanh nghiệp'], ['maSoThue', 'Mã số thuế'], ['email', 'Email']],
    beneficiaries: [['tenBenThuHuong', 'Tên bên thụ hưởng'], ['quocGia', 'Quốc gia']],
    banks: [['tenNganHang', 'Tên ngân hàng'], ['maSWIFT', 'Mã SWIFT']],
    creditLimits: [['maKHDN', 'Khách hàng'], ['soTienHanMuc', 'Số tiền hạn mức'], ['loaiTien', 'Loại tiền']],
  };
  const fields = rules[resource] || [];
  const errors = fields
    .filter(([name]) => input[name] === undefined || String(input[name]).trim() === '')
    .map(([name, label]) => ({ field: name, code: 'REQUIRED', message: `${label} không được để trống.` }));
  if (resource === 'employees' && input.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) {
    errors.push({ field: 'email', code: 'INVALID_FORMAT', message: 'Email không đúng định dạng.' });
  }
  if (resource === 'customers' && input.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) {
    errors.push({ field: 'email', code: 'INVALID_FORMAT', message: 'Email không đúng định dạng.' });
  }
  if (resource === 'employees' && !MOCK_BO_PHAN.some((item) => item.maBoPhan === input.maBoPhan)) {
    errors.push({ field: 'maBoPhan', code: 'INVALID_REFERENCE', message: 'Bộ phận không hợp lệ.' });
  }
  if (resource === 'employees' && !MOCK_VAI_TRO.some((item) => item.maVaiTro === input.maVaiTro)) {
    errors.push({ field: 'maVaiTro', code: 'INVALID_REFERENCE', message: 'Vai trò không hợp lệ.' });
  }
  if (resource === 'customers' && MOCK_KHACH_HANG_DN.some((item) => item.maSoThue === input.maSoThue && item.maKHDN !== input.id)) {
    errors.push({ field: 'maSoThue', code: 'DUPLICATE', message: 'Mã số thuế đã tồn tại trong dữ liệu mock.' });
  }
  if (errors.length) {
    throw createErrorResponse({ httpStatus: 422, code: 'VALIDATION_ERROR', message: 'Thông tin chưa hợp lệ.', details: errors });
  }
}

/**
 * GET /api/v1/{employees|departments|roles|document-types|statuses|lc-types|customers|beneficiaries|banks|credit-limits}
 */
export async function listAdminRecords(resource, { keyword = '', status = 'ALL', page = 1, size = 100 } = {}, options = {}) {
  return simulateMockRequest(() => {
    const table = getTable(resource);
    const query = keyword.trim().toLowerCase();
    const filtered = table.filter((record) => {
      if (status !== 'ALL' && String(record.trangThai ?? record.trangThaiLamViec ?? record.trangThaiHanMuc ?? '') !== status) return false;
      return !query || Object.values(record).filter((value) => value !== null && value !== undefined)
        .join(' ').toLowerCase().includes(query);
    });
    const safeSize = Math.min(100, Math.max(1, Number(size) || 100));
    const totalPages = Math.ceil(filtered.length / safeSize);
    const safePage = Math.min(Math.max(1, Number(page) || 1), Math.max(1, totalPages));
    return createSuccessResponse(
      filtered.slice((safePage - 1) * safeSize, safePage * safeSize),
      `Lấy danh sách ${resource} thành công.`,
      { page: safePage, size: safeSize, total: filtered.length, totalPages }
    );
  }, options);
}

/**
 * POST/PATCH /api/v1/{resource}
 */
export async function saveAdminRecord(resource, input, { id = null } = {}, options = {}) {
  return simulateMockRequest(() => {
    const table = getTable(resource);
    const keyField = primaryKeys[resource][0];
    const existing = id ? table.find((item) => item[keyField] === id) : null;
    if (id && !existing) {
      throw createErrorResponse({ httpStatus: 404, code: 'NOT_FOUND', message: 'Không tìm thấy bản ghi cần cập nhật.' });
    }
    const normalized = { ...input };
    validateRecord(resource, { ...existing, ...normalized, id });
    const record = existing
      ? Object.assign(existing, normalized)
      : { [keyField]: nextKey(resource), ...normalized };
    if (!existing) table.unshift(record);
    return createSuccessResponse(record, existing ? 'Cập nhật thông tin thành công.' : 'Tạo bản ghi thành công.');
  }, options);
}

/**
 * GET /api/v1/search/lc-applications and /api/v1/lc-applications/:id/history
 */
export async function searchWorkflow({ keyword = '', statusId = 'ALL', fromDate = '', toDate = '', customerId = null, page = 1, size = 20 } = {}, options = {}) {
  const result = await listApplications({ keyword, statusId, fromDate, toDate, customerId, page, size }, options);
  return createSuccessResponse(result.data, 'Tra cứu hồ sơ thành công.', result.meta);
}

/**
 * GET /api/v1/reports/*
 * Totals are grouped by currency. Financial values are never combined across currencies.
 */
export async function getReportData({ fromDate = '', toDate = '', statusId = 'ALL', lcTypeId = 'ALL', employeeId = 'ALL', currency = 'ALL' } = {}, options = {}) {
  return simulateMockRequest(() => {
    const requests = MOCK_HO_SO_LC.filter((record) => {
      const date = (record.ngayNop || record.ngayTao || '').slice(0, 10);
      return (!fromDate || date >= fromDate) &&
        (!toDate || date <= toDate) &&
        (statusId === 'ALL' || record.maTrangThai === statusId) &&
        (lcTypeId === 'ALL' || record.maLoaiLC === lcTypeId) &&
        (employeeId === 'ALL' || record.maNVPhuTrach === employeeId);
    });
    const requestIds = new Set(requests.map((record) => record.maHoSoLC));
    const byStatus = MOCK_TRANG_THAI.map((status) => ({
      statusId: status.maTrangThai,
      statusName: status.tenTrangThai,
      count: requests.filter((record) => record.maTrangThai === status.maTrangThai).length,
    })).filter((item) => item.count > 0);
    const withinRange = (value) => {
      if (!value) return false;
      const date = value.slice(0, 10);
      return (!fromDate || date >= fromDate) && (!toDate || date <= toDate);
    };
    const currencySet = new Set(requests.map((record) => record.loaiTien));
    MOCK_PHI_MO_LC.filter((fee) => requestIds.has(fee.maHoSoLC) && fee.trangThaiThu === 'DA_THU' && withinRange(fee.ngayThu)).forEach((fee) => currencySet.add(fee.loaiTien));
    MOCK_KY_QUY.filter((deposit) => requestIds.has(deposit.maHoSoLC) && deposit.trangThai === 'DA_THU' && withinRange(deposit.ngayNop)).forEach((deposit) => currencySet.add(deposit.loaiTien));
    const currencies = [...currencySet].filter((item) => currency === 'ALL' || item === currency);
    const rangeIssued = MOCK_THU_TIN_DUNG.filter((letter) =>
      requestIds.has(letter.maHoSoLC) &&
      (currency === 'ALL' || letter.loaiTien === currency) &&
      withinRange(letter.ngayPhatHanh)
    );
    const rangeFees = MOCK_PHI_MO_LC.filter((fee) =>
      requestIds.has(fee.maHoSoLC) && fee.trangThaiThu === 'DA_THU' && withinRange(fee.ngayThu) && (currency === 'ALL' || fee.loaiTien === currency)
    );
    const rangeDeposits = MOCK_KY_QUY.filter((deposit) =>
      requestIds.has(deposit.maHoSoLC) && deposit.trangThai === 'DA_THU' && withinRange(deposit.ngayNop) && (currency === 'ALL' || deposit.loaiTien === currency)
    );
    const amountsByCurrency = currencies.map((currency) => ({
      currency,
      requestedAmount: requests.filter((record) => record.loaiTien === currency)
        .reduce((sum, record) => sum + record.soTienDeNghi, 0),
      issuedAmount: rangeIssued.filter((letter) => letter.loaiTien === currency)
        .reduce((sum, letter) => sum + letter.soTien, 0),
      feesCollected: rangeFees.filter((fee) => fee.loaiTien === currency)
        .reduce((sum, fee) => sum + fee.soTien, 0),
      depositsCollected: rangeDeposits.filter((deposit) => deposit.loaiTien === currency)
        .reduce((sum, deposit) => sum + deposit.soTienKyQuy, 0),
    }));
    return createSuccessResponse({
      overview: {
        totalApplications: requests.length,
        issuedCount: requests.filter((record) => record.maTrangThai === 'TT08').length,
        rejectedCount: requests.filter((record) => record.maTrangThai === 'TT09').length,
        pendingCount: requests.filter((record) => !['TT08', 'TT09'].includes(record.maTrangThai)).length,
      },
      byStatus,
      amountsByCurrency,
      staffWorkload: MOCK_NHAN_VIEN.map((staff) => ({
        employeeId: staff.maNV,
        employeeName: staff.hoTen,
        assignedCount: requests.filter((record) => record.maNVPhuTrach === staff.maNV).length,
        needsConfirmation: true,
      })),
      needsConfirmation: ['Quy tắc SLA, kỳ ghi nhận và định nghĩa workload do Backend/nghiệp vụ xác nhận.'],
    }, 'Lấy dữ liệu báo cáo thành công.');
  }, options);
}

/**
 * PATCH /api/v1/notifications/:notificationId/read
 * Read state is volatile mock UI state only; no notifications table exists.
 */
const readNotifications = new Set();
export function markNotificationRead(notificationId) {
  readNotifications.add(notificationId);
  return createSuccessResponse({ notificationId, read: true, persistence: 'volatile-mock' }, 'Đánh dấu thông báo đã đọc trong phiên mock.');
}

export function isNotificationRead(notificationId) {
  return readNotifications.has(notificationId);
}

export function getAuditRows(keyword = '') {
  const query = keyword.trim().toLowerCase();
  return MOCK_LICH_SU_XU_LY.filter((item) => {
    if (!query) return true;
    return `${item.maHoSoLC} ${item.hanhDong} ${item.noiDung}`.toLowerCase().includes(query);
  });
}

export function getReferenceTables() {
  return {
    employees: MOCK_NHAN_VIEN,
    departments: MOCK_BO_PHAN,
    roles: MOCK_VAI_TRO,
    documentTypes: MOCK_LOAI_CHUNG_TU,
    statuses: MOCK_TRANG_THAI,
    lcTypes: MOCK_LOAI_LC,
    customers: MOCK_KHACH_HANG_DN,
    beneficiaries: MOCK_BEN_THU_HUONG,
    banks: MOCK_NGAN_HANG_LIEN_QUAN,
    creditLimits: MOCK_HAN_MUC,
    approvals: MOCK_PHE_DUYET,
    supplements: MOCK_YEU_CAU_BO_SUNG,
  };
}
