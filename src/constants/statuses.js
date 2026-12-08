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
  CHO_XU_LY: { variant: 'info', label: 'Chờ xử lý' },
};
