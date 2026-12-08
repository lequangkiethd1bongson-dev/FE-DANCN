/**
 * Dashboard Service cho 5 Actor trong Giai đoạn 1.
 * Mỗi hàm ánh xạ tới endpoint chuẩn bị bàn giao cho Backend trong README.md.
 * Sau này chỉ cần thay phần thân hàm bằng fetch() mà không sửa UI.
 */

import {
  MOCK_BEN_THU_HUONG,
  MOCK_BO_PHAN,
  MOCK_HAN_MUC,
  MOCK_HO_SO_LC,
  MOCK_KHACH_HANG_DN,
  MOCK_LICH_SU_XU_LY,
  MOCK_LOAI_LC,
  MOCK_NHAN_VIEN,
  MOCK_PHE_DUYET,
  MOCK_TRANG_THAI,
  MOCK_VAI_TRO,
  MOCK_YEU_CAU_BO_SUNG,
} from '../mocks/db.mock.js';
import { createSuccessResponse, simulateMockRequest } from './api-client.js';

function enrichLcRequest(item) {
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
    lcTypeId: item.maLoaiLC,
    lcTypeName: lcType ? lcType.tenLoaiLC : item.maLoaiLC,
    statusId: item.maTrangThai,
    statusName: status ? status.tenTrangThai : item.maTrangThai,
    creditLimitId: item.maHanMuc,
    creditLimitAmount: creditLimit ? creditLimit.soTienHanMuc : null,
    creditLimitCurrency: creditLimit ? creditLimit.loaiTien : item.loaiTien,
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

function paginateAndFilter(items, { search = '', statusId = 'ALL', page = 1, pageSize = 5, simulateEmpty = false } = {}) {
  if (simulateEmpty) {
    return {
      items: [],
      meta: { page: 1, pageSize, totalItems: 0, totalPages: 0 },
    };
  }

  const normalizedSearch = search.trim().toLowerCase();
  const filtered = items.filter((row) => {
    const matchStatus = !statusId || statusId === 'ALL' || row.statusId === statusId;
    if (!matchStatus) return false;
    if (!normalizedSearch) return true;
    const haystack = [
      row.requestId,
      row.customerName,
      row.beneficiaryName,
      row.contractNumber,
      row.goodsDescription,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedSearch);
  });

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    items: filtered.slice(start, start + pageSize),
    meta: {
      page: safePage,
      pageSize,
      totalItems,
      totalPages: totalItems === 0 ? 0 : totalPages,
    },
  };
}

/**
 * KH-DASH-01: GET /api/v1/customer/dashboard
 */
export async function getCustomerDashboard(
  { customerId = 'KHDN001', search = '', statusId = 'ALL', page = 1, pageSize = 5 } = {},
  options = {}
) {
  return simulateMockRequest(() => {
    const customer = MOCK_KHACH_HANG_DN.find((c) => c.maKHDN === customerId) || MOCK_KHACH_HANG_DN[0];
    const customerLimits = MOCK_HAN_MUC.filter((h) => h.maKHDN === customer.maKHDN);
    const ownRecords = MOCK_HO_SO_LC.filter((h) => h.maKHDN === customer.maKHDN).map(enrichLcRequest);
    const activeLimit = customerLimits[0] || null;
    const totalUsedUsd = ownRecords
      .filter((r) => !['TT01', 'TT09'].includes(r.statusId) && r.currency === 'USD')
      .reduce((sum, r) => sum + r.requestedAmount, 0);

    const kpis = {
      totalRequests: ownRecords.length,
      inProgressCount: ownRecords.filter((r) => ['TT02', 'TT03', 'TT05', 'TT06', 'TT07'].includes(r.statusId)).length,
      supplementRequiredCount: ownRecords.filter((r) => r.statusId === 'TT04').length,
      issuedCount: ownRecords.filter((r) => r.statusId === 'TT08').length,
      creditLimitTotal: activeLimit ? activeLimit.soTienHanMuc : 0,
      creditLimitRemaining: activeLimit ? Math.max(0, activeLimit.soTienHanMuc - totalUsedUsd) : 0,
      creditLimitCurrency: activeLimit ? activeLimit.loaiTien : 'USD',
    };

    const table = paginateAndFilter(ownRecords, {
      search,
      statusId,
      page,
      pageSize,
      simulateEmpty: options.simulateEmpty,
    });

    const pendingSupplements = MOCK_YEU_CAU_BO_SUNG.filter((y) =>
      ownRecords.some((r) => r.requestId === y.maHoSoLC)
    );

    return createSuccessResponse(
      {
        customer: {
          customerId: customer.maKHDN,
          companyName: customer.tenDoanhNghiep,
          taxCode: customer.maSoThue,
          representativeName: customer.hoTenNguoiDaiDien,
        },
        kpis,
        pendingSupplements,
        statuses: MOCK_TRANG_THAI,
        items: table.items,
      },
      'Lấy dữ liệu tổng quan Khách hàng doanh nghiệp thành công.',
      table.meta
    );
  }, options);
}

/**
 * TO-DASH-01: GET /api/v1/trade-ops/dashboard
 */
export async function getTradeOpsDashboard({ search = '', statusId = 'ALL', page = 1, pageSize = 5 } = {}, options = {}) {
  return simulateMockRequest(() => {
    const allRecords = MOCK_HO_SO_LC.filter((h) => h.maTrangThai !== 'TT01').map(enrichLcRequest);
    const kpis = {
      waitingIntakeCount: allRecords.filter((r) => r.statusId === 'TT02').length,
      checkingDocsCount: allRecords.filter((r) => r.statusId === 'TT03').length,
      supplementWaitingCount: allRecords.filter((r) => r.statusId === 'TT04').length,
      readyToIssueCount: allRecords.filter((r) => r.statusId === 'TT07').length,
      issuedCount: allRecords.filter((r) => r.statusId === 'TT08').length,
    };

    const table = paginateAndFilter(allRecords, {
      search,
      statusId,
      page,
      pageSize,
      simulateEmpty: options.simulateEmpty,
    });

    return createSuccessResponse(
      {
        kpis,
        statuses: MOCK_TRANG_THAI.filter((s) => s.maTrangThai !== 'TT01'),
        items: table.items,
      },
      'Lấy dữ liệu tổng quan Trade Ops thành công.',
      table.meta
    );
  }, options);
}

/**
 * TD-DASH-01: GET /api/v1/credit/dashboard
 */
export async function getCreditDashboard({ search = '', statusId = 'ALL', page = 1, pageSize = 5 } = {}, options = {}) {
  return simulateMockRequest(() => {
    const creditRecords = MOCK_HO_SO_LC.filter((h) =>
      ['TT05', 'TT06', 'TT07', 'TT09'].includes(h.maTrangThai)
    ).map(enrichLcRequest);

    const kpis = {
      pendingAppraisalCount: creditRecords.filter((r) => r.statusId === 'TT05').length,
      submittedForApprovalCount: creditRecords.filter((r) => r.statusId === 'TT06').length,
      approvedCount: creditRecords.filter((r) => r.statusId === 'TT07').length,
      activeLimitsCount: MOCK_HAN_MUC.filter((h) => h.trangThaiHanMuc === 'CON_HIEU_LUC').length,
      expiringLimitsCount: MOCK_HAN_MUC.filter((h) => h.trangThaiHanMuc === 'SAP_HET_HAN').length,
    };

    const table = paginateAndFilter(creditRecords, {
      search,
      statusId,
      page,
      pageSize,
      simulateEmpty: options.simulateEmpty,
    });

    return createSuccessResponse(
      {
        kpis,
        creditLimits: MOCK_HAN_MUC.map((h) => ({
          creditLimitId: h.maHanMuc,
          customerId: h.maKHDN,
          customerName: MOCK_KHACH_HANG_DN.find((c) => c.maKHDN === h.maKHDN)?.tenDoanhNghiep || h.maKHDN,
          amount: h.soTienHanMuc,
          currency: h.loaiTien,
          validFrom: h.ngayHieuLuc,
          validTo: h.ngayHetHan,
          depositCondition: h.dieuKienKyQuy,
          status: h.trangThaiHanMuc,
        })),
        statuses: MOCK_TRANG_THAI.filter((s) => ['TT05', 'TT06', 'TT07', 'TT09'].includes(s.maTrangThai)),
        items: table.items,
      },
      'Lấy dữ liệu tổng quan Tín dụng thành công.',
      table.meta
    );
  }, options);
}

/**
 * QL-DASH-01: GET /api/v1/manager/dashboard
 */
export async function getManagerDashboard({ search = '', statusId = 'ALL', page = 1, pageSize = 5 } = {}, options = {}) {
  return simulateMockRequest(() => {
    const managerRecords = MOCK_HO_SO_LC.filter((h) =>
      ['TT06', 'TT07', 'TT08', 'TT09'].includes(h.maTrangThai)
    ).map((item) => {
      const enriched = enrichLcRequest(item);
      const approval = MOCK_PHE_DUYET.find((p) => p.maHoSoLC === item.maHoSoLC);
      return {
        ...enriched,
        approvalId: approval ? approval.maPheDuyet : null,
        approvalRound: approval ? approval.lanPheDuyet : 1,
        approvalResult: approval ? approval.ketQua : 'CHO_XU_LY',
        approvalOpinion: approval ? approval.yKien : 'Chờ Ban phê duyệt xem xét.',
      };
    });

    const totalPendingUsd = managerRecords
      .filter((r) => r.statusId === 'TT06' && r.currency === 'USD')
      .reduce((sum, r) => sum + r.requestedAmount, 0);

    const kpis = {
      pendingApprovalCount: managerRecords.filter((r) => r.statusId === 'TT06').length,
      approvedAwaitingIssueCount: managerRecords.filter((r) => r.statusId === 'TT07').length,
      issuedTotalCount: managerRecords.filter((r) => r.statusId === 'TT08').length,
      rejectedCount: managerRecords.filter((r) => r.statusId === 'TT09').length,
      pendingVolumeUsd: totalPendingUsd,
    };

    const table = paginateAndFilter(managerRecords, {
      search,
      statusId,
      page,
      pageSize,
      simulateEmpty: options.simulateEmpty,
    });

    return createSuccessResponse(
      {
        kpis,
        statuses: MOCK_TRANG_THAI.filter((s) => ['TT06', 'TT07', 'TT08', 'TT09'].includes(s.maTrangThai)),
        items: table.items,
      },
      'Lấy dữ liệu tổng quan Cấp quản lý thành công.',
      table.meta
    );
  }, options);
}

/**
 * QT-DASH-01: GET /api/v1/admin/dashboard
 */
export async function getAdminDashboard({ search = '', page = 1, pageSize = 5 } = {}, options = {}) {
  return simulateMockRequest(() => {
    const enrichedLogs = MOCK_LICH_SU_XU_LY.map((log) => {
      const staff = MOCK_NHAN_VIEN.find((n) => n.maNV === log.maNV);
      const cust = MOCK_KHACH_HANG_DN.find((c) => c.maKHDN === log.maKHDN);
      const oldStatus = MOCK_TRANG_THAI.find((s) => s.maTrangThai === log.maTrangThaiCu);
      const newStatus = MOCK_TRANG_THAI.find((s) => s.maTrangThai === log.maTrangThaiMoi);

      return {
        historyId: log.maLichSu,
        requestId: log.maHoSoLC,
        actorDisplay: staff ? `${staff.hoTen} (${staff.maNV})` : cust ? `${cust.tenDoanhNghiep} (${cust.maKHDN})` : 'Hệ thống',
        oldStatusId: log.maTrangThaiCu,
        oldStatusName: oldStatus ? oldStatus.tenTrangThai : '—',
        newStatusId: log.maTrangThaiMoi,
        newStatusName: newStatus ? newStatus.tenTrangThai : log.maTrangThaiMoi,
        action: log.hanhDong,
        content: log.noiDung,
        timestamp: log.thoiGian,
      };
    });

    const normalizedSearch = search.trim().toLowerCase();
    const filteredLogs = options.simulateEmpty
      ? []
      : enrichedLogs.filter((l) => {
          if (!normalizedSearch) return true;
          return `${l.historyId} ${l.requestId} ${l.actorDisplay} ${l.action} ${l.content}`
            .toLowerCase()
            .includes(normalizedSearch);
        });

    const totalItems = filteredLogs.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
    const start = (safePage - 1) * pageSize;

    return createSuccessResponse(
      {
        kpis: {
          departmentCount: MOCK_BO_PHAN.length,
          roleCount: MOCK_VAI_TRO.length,
          staffCount: MOCK_NHAN_VIEN.length,
          corporateCustomerCount: MOCK_KHACH_HANG_DN.length,
          lcTypeCount: MOCK_LOAI_LC.length,
          statusCount: MOCK_TRANG_THAI.length,
        },
        departments: MOCK_BO_PHAN,
        roles: MOCK_VAI_TRO,
        items: filteredLogs.slice(start, start + pageSize),
      },
      'Lấy dữ liệu tổng quan Quản trị hệ thống thành công.',
      {
        page: safePage,
        pageSize,
        totalItems,
        totalPages: totalItems === 0 ? 0 : totalPages,
      }
    );
  }, options);
}
