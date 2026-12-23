/**
 * Ánh xạ trạng thái từ bảng TRANGTHAI sang kiểu hiển thị Badge trên UI.
 * Không tự tạo thêm trạng thái nghiệp vụ ngoài dữ liệu bảng TRANGTHAI.
 */

export const STATUS_BADGE_MAP = {
  TT01: { variant: 'neutral', label: 'Nháp' },
  TT02: { variant: 'info', label: 'Đã nộp – Chờ tiếp nhận' },
  TT03: { variant: 'info', label: 'Đang kiểm tra chứng từ' },
  TT04: { variant: 'warning', label: 'Yêu cầu bổ sung' },
  TT05: { variant: 'warning', label: 'Đang thẩm định tín dụng' },
  TT06: { variant: 'info', label: 'Chờ cấp quản lý phê duyệt' },
  TT07: { variant: 'success', label: 'Đã phê duyệt – Chờ ký quỹ & phí' },
  TT08: { variant: 'success', label: 'Đã phát hành L/C' },
  TT09: { variant: 'error', label: 'Từ chối' },
};

export function getStatusBadgeMeta(statusId, fallbackName = 'Không xác định') {
  return STATUS_BADGE_MAP[statusId] || { variant: 'neutral', label: fallbackName };
}

export const APPROVAL_RESULT_BADGE = {
  PHE_DUYET: { variant: 'success', label: 'Phê duyệt' },
  TU_CHOI: { variant: 'error', label: 'Từ chối' },
  TRA_VE: { variant: 'warning', label: 'Trả về tín dụng' },
  CHO_XU_LY: { variant: 'info', label: 'Chờ xử lý' },
};

export const DOMAIN_BADGE_MAP = {
  // Kiểm tra chứng từ
  HOP_LE: { variant: 'success', label: 'Hợp lệ' },
  KHONG_HOP_LE: { variant: 'error', label: 'Không hợp lệ' },
  CAN_BO_SUNG: { variant: 'warning', label: 'Cần bổ sung' },
  CHO_KIEM_TRA: { variant: 'info', label: 'Chờ kiểm tra' },
  // Bổ sung
  CHO_BO_SUNG: { variant: 'warning', label: 'Chờ bổ sung' },
  DA_PHAN_HOI: { variant: 'success', label: 'Đã phản hồi' },
  // Ký quỹ & phí
  DA_THU: { variant: 'success', label: 'Đã thu' },
  CHO_THU: { variant: 'warning', label: 'Chờ thu' },
  CHUA_THU: { variant: 'warning', label: 'Chưa thu' },
  // Trạng thái hoạt động & hạn mức
  HOAT_DONG: { variant: 'success', label: 'Đang hoạt động' },
  NGUNG_HOAT_DONG: { variant: 'neutral', label: 'Ngừng hoạt động' },
  DANG_LAM_VIEC: { variant: 'success', label: 'Đang làm việc' },
  TAM_NGHI: { variant: 'warning', label: 'Tạm nghỉ' },
  NGHI_VIEC: { variant: 'neutral', label: 'Nghỉ việc' },
  CON_HIEU_LUC: { variant: 'success', label: 'Còn hiệu lực' },
  HIEU_LUC: { variant: 'success', label: 'Còn hiệu lực' },
  SAP_HET_HAN: { variant: 'warning', label: 'Sắp hết hạn' },
  HET_HAN: { variant: 'error', label: 'Hết hạn' },
  TAM_DUNG: { variant: 'neutral', label: 'Tạm dừng' },
};

export const ACTION_LABEL_MAP = {
  TAO_BAN_NHAP: 'Tạo bản nháp hồ sơ',
  NOP_HO_SO: 'Nộp hồ sơ mở L/C',
  TIEP_NHAN_HO_SO: 'Tiếp nhận hồ sơ',
  KIEM_TRA_CHUNG_TU: 'Kiểm tra chứng từ',
  YEU_CAU_BO_SUNG: 'Yêu cầu bổ sung',
  PHAN_HOI_BO_SUNG: 'Phản hồi bổ sung',
  HOAN_TAT_KIEM_TRA_CHUNG_TU: 'Hoàn tất kiểm tra chứng từ',
  THAM_DINH_TAI_SAN_BAO_DAM: 'Thẩm định tài sản bảo đảm',
  THAM_DINH_DIEU_KIEN_MO_LC: 'Thẩm định điều kiện mở L/C',
  TRINH_PHE_DUYET: 'Trình phê duyệt',
  PHE_DUYET_HO_SO: 'Phê duyệt hồ sơ',
  TU_CHOI_HO_SO: 'Từ chối hồ sơ',
  TRA_VE_TIN_DUNG: 'Trả về tín dụng thẩm định lại',
  PHAT_HANH_LC: 'Phát hành L/C',
  PHAT_HANH_LC_MO_PHONG: 'Phát hành L/C',
};

export function getActionLabel(actionCode) {
  return ACTION_LABEL_MAP[actionCode] || actionCode || 'Cập nhật';
}

export function getDomainBadgeMeta(code) {
  return DOMAIN_BADGE_MAP[code] || { variant: 'neutral', label: code || '—' };
}
