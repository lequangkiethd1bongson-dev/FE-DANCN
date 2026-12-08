/**
 * Service Thông báo xử lý cho Khách hàng doanh nghiệp (KH-NOTIF-01).
 * Tổng hợp từ LICHSUXULY, YEUCAUBOSUNG và PHEDUYET theo MaKHDN.
 */

import {
  MOCK_HO_SO_LC,
  MOCK_LICH_SU_XU_LY,
  MOCK_NHAN_VIEN,
  MOCK_TRANG_THAI,
  MOCK_YEU_CAU_BO_SUNG,
} from '../mocks/db.mock.js';
import { createSuccessResponse, simulateMockRequest } from './api-client.js';

export async function getCustomerNotifications({ customerId = 'KHDN001', filterType = 'ALL' } = {}, options = {}) {
  return simulateMockRequest(() => {
    const ownIds = new Set(MOCK_HO_SO_LC.filter((h) => h.maKHDN === customerId).map((h) => h.maHoSoLC));

    const historyNotifs = MOCK_LICH_SU_XU_LY.filter((l) => ownIds.has(l.maHoSoLC)).map((l) => {
      const staff = MOCK_NHAN_VIEN.find((n) => n.maNV === l.maNV);
      const newStatus = MOCK_TRANG_THAI.find((s) => s.maTrangThai === l.maTrangThaiMoi);
      return {
        notificationId: `NTF-${l.maLichSu}`,
        sourceType: l.maTrangThaiMoi === 'TT04' ? 'SUPPLEMENT' : 'STATUS_CHANGE',
        requestId: l.maHoSoLC,
        title: newStatus ? `Cập nhật trạng thái: ${newStatus.tenTrangThai}` : l.hanhDong,
        content: l.noiDung,
        actorName: staff ? staff.hoTen : 'Hệ thống / Doanh nghiệp',
        timestamp: l.thoiGian,
        statusId: l.maTrangThaiMoi,
        requiresAction: l.maTrangThaiMoi === 'TT04',
      };
    });

    const supplementNotifs = MOCK_YEU_CAU_BO_SUNG.filter(
      (y) => ownIds.has(y.maHoSoLC) && y.trangThaiPhanHoi === 'CHO_BO_SUNG'
    ).map((y) => ({
      notificationId: `NTF-${y.maYeuCauBS}`,
      sourceType: 'SUPPLEMENT',
      requestId: y.maHoSoLC,
      title: `Yêu cầu bổ sung chứng từ (${y.maYeuCauBS})`,
      content: y.noiDungYeuCau,
      actorName: MOCK_NHAN_VIEN.find((n) => n.maNV === y.maNV)?.hoTen || 'Nhân viên Trade Ops',
      timestamp: y.ngayYeuCau,
      dueDate: y.hanBoSung,
      statusId: 'TT04',
      requiresAction: true,
    }));

    const merged = [...supplementNotifs, ...historyNotifs].sort(
      (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
    );

    const items = options.simulateEmpty
      ? []
      : merged.filter((item) => {
          if (filterType === 'ACTION_REQUIRED') return item.requiresAction;
          if (filterType === 'STATUS_CHANGE') return item.sourceType === 'STATUS_CHANGE';
          return true;
        });

    return createSuccessResponse(
      {
        summary: {
          total: merged.length,
          actionRequiredCount: merged.filter((m) => m.requiresAction).length,
        },
        items,
      },
      'Lấy danh sách thông báo xử lý thành công.'
    );
  }, options);
}
