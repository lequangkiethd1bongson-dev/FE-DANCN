/**
 * Định nghĩa 5 Actor độc lập trong hệ thống IS063.
 * Không gộp các vai trò nhân viên.
 */

export const ACTOR_CODES = {
  CUSTOMER: 'KHACH_HANG_DN',
  TRADE_OPS: 'TRADE_OPS',
  CREDIT: 'TIN_DUNG',
  MANAGER: 'CAP_QUAN_LY',
  ADMIN: 'QUAN_TRI_VIEN',
};

export const IS_DEMO_MODE =
  import.meta?.env?.VITE_ENABLE_DEMO_MODE !== undefined
    ? String(import.meta.env.VITE_ENABLE_DEMO_MODE).toLowerCase() === 'true'
    : Boolean(import.meta?.env?.DEV);

/**
 * Tài khoản mẫu dùng để điền nhanh trên màn hình Đăng nhập / Chuyển vai trò kiểm thử
 * khi VITE_ENABLE_DEMO_MODE=true.
 */
export const DEMO_LOGIN_PRESETS = IS_DEMO_MODE
  ? [
      { actorCode: ACTOR_CODES.CUSTOMER, username: 'khachhang@minhphat.vn' },
      { actorCode: ACTOR_CODES.TRADE_OPS, username: 'tradeops@bank-is063.vn' },
      { actorCode: ACTOR_CODES.CREDIT, username: 'tindung@bank-is063.vn' },
      { actorCode: ACTOR_CODES.MANAGER, username: 'quanly@bank-is063.vn' },
      { actorCode: ACTOR_CODES.ADMIN, username: 'admin@bank-is063.vn' },
    ]
  : [];

export const ACTORS = {
  [ACTOR_CODES.CUSTOMER]: {
    code: ACTOR_CODES.CUSTOMER,
    label: 'Khách hàng doanh nghiệp',
    shortLabel: 'Doanh nghiệp',
    roleSummary: 'Doanh nghiệp xuất nhập khẩu',
    dbSource: 'KHACHHANGDN',
    roleId: null,
    defaultRoute: '/customer/dashboard',
    badgeClass: 'ds-badge-primary',
    description: 'Lập yêu cầu mở L/C, tải chứng từ, bổ sung hồ sơ và theo dõi tiến độ phát hành.',
    menu: [
      { id: 'KH-DASH-01', label: 'Tổng quan hồ sơ', path: '/customer/dashboard', icon: 'dashboard', implemented: true },
      { id: 'KH-LC-LIST', label: 'Danh sách hồ sơ L/C', path: '/customer/lc', icon: 'folder', implemented: true },
      { id: 'KH-LC-01', label: 'Tạo yêu cầu mở L/C', path: '/customer/lc/create', icon: 'plus-circle', implemented: true },
      { id: 'KH-DOC-01', label: 'Chứng từ & Bổ sung', path: '/customer/documents', icon: 'document', implemented: true },
      { id: 'KH-NOTIF-01', label: 'Thông báo xử lý', path: '/customer/notifications', icon: 'bell', implemented: true },
      { id: 'KH-SEARCH-01', label: 'Tra cứu hồ sơ', path: '/customer/search', icon: 'search', implemented: true },
    ],
  },
  [ACTOR_CODES.TRADE_OPS]: {
    code: ACTOR_CODES.TRADE_OPS,
    label: 'Nhân viên Trade Ops',
    shortLabel: 'Trade Ops',
    roleSummary: 'Thanh toán Quốc tế',
    dbSource: 'NHANVIEN + VAITRO (VT02)',
    roleId: 'VT02',
    defaultRoute: '/trade-ops/dashboard',
    badgeClass: 'ds-badge-info',
    description: 'Tiếp nhận, kiểm tra tính hợp lệ chứng từ, yêu cầu bổ sung, thu ký quỹ/phí và phát hành L/C.',
    menu: [
      { id: 'TO-DASH-01', label: 'Tổng quan Trade Ops', path: '/trade-ops/dashboard', icon: 'dashboard', implemented: true },
      { id: 'TO-LC-LIST', label: 'Tra cứu hồ sơ L/C', path: '/trade-ops/applications', icon: 'folder', implemented: true },
      { id: 'TO-INTAKE-01', label: 'Hàng đợi tiếp nhận', path: '/trade-ops/intake', icon: 'inbox', implemented: true },
      { id: 'TO-SUPP-01', label: 'Yêu cầu bổ sung', path: '/trade-ops/supplements', icon: 'alert', implemented: true },
      { id: 'TO-ISSUE-01', label: 'Ký quỹ, Phí & Phát hành L/C', path: '/trade-ops/issuance', icon: 'shield-check', implemented: true },
      { id: 'TO-HIST-01', label: 'Tra cứu & Lịch sử', path: '/trade-ops/history', icon: 'history', implemented: true },
      { id: 'TO-NOTIF-01', label: 'Trung tâm thông báo', path: '/trade-ops/notifications', icon: 'bell', implemented: true },
    ],
  },
  [ACTOR_CODES.CREDIT]: {
    code: ACTOR_CODES.CREDIT,
    label: 'Nhân viên Tín dụng',
    shortLabel: 'Tín dụng',
    roleSummary: 'Thẩm định & Hạn mức',
    dbSource: 'NHANVIEN + VAITRO (VT03)',
    roleId: 'VT03',
    defaultRoute: '/credit/dashboard',
    badgeClass: 'ds-badge-warning',
    description: 'Thẩm định hạn mức tín dụng, kiểm tra tỷ lệ ký quỹ đề nghị và lập đề xuất trình duyệt.',
    menu: [
      { id: 'TD-DASH-01', label: 'Tổng quan Tín dụng', path: '/credit/dashboard', icon: 'dashboard', implemented: true },
      { id: 'TD-LC-LIST', label: 'Tra cứu hồ sơ L/C', path: '/credit/applications', icon: 'folder', implemented: true },
      { id: 'TD-APPRAISAL-01', label: 'Thẩm định hạn mức & Ký quỹ', path: '/credit/appraisal', icon: 'scale', implemented: true },
      { id: 'TD-PROPOSAL-01', label: 'Lập đề xuất mở L/C', path: '/credit/proposals', icon: 'document', implemented: true },
      { id: 'TD-LIMITS-01', label: 'Hạn mức tín dụng', path: '/credit/limits', icon: 'scale', implemented: true },
      { id: 'TD-NOTIF-01', label: 'Trung tâm thông báo', path: '/credit/notifications', icon: 'bell', implemented: true },
    ],
  },
  [ACTOR_CODES.MANAGER]: {
    code: ACTOR_CODES.MANAGER,
    label: 'Cấp quản lý',
    shortLabel: 'Quản lý',
    roleSummary: 'Ban Phê duyệt & Điều hành',
    dbSource: 'NHANVIEN + VAITRO (VT04)',
    roleId: 'VT04',
    defaultRoute: '/manager/dashboard',
    badgeClass: 'ds-badge-success',
    description: 'Xem xét đề xuất thẩm định, phê duyệt hoặc từ chối mở L/C và giám sát rủi ro tổng thể.',
    menu: [
      { id: 'QL-DASH-01', label: 'Tổng quan Điều hành', path: '/manager/dashboard', icon: 'dashboard', implemented: true },
      { id: 'QL-LC-LIST', label: 'Tra cứu hồ sơ L/C', path: '/manager/applications', icon: 'folder', implemented: true },
      { id: 'QL-APPROVE-01', label: 'Danh sách chờ phê duyệt', path: '/manager/approvals', icon: 'check-circle', implemented: true },
      { id: 'QL-REPORT-01', label: 'Báo cáo & Thống kê', path: '/manager/reports', icon: 'chart', implemented: true },
      { id: 'QL-SEARCH-01', label: 'Tra cứu hồ sơ', path: '/manager/search', icon: 'search', implemented: true },
      { id: 'QL-NOTIF-01', label: 'Trung tâm thông báo', path: '/manager/notifications', icon: 'bell', implemented: true },
    ],
  },
  [ACTOR_CODES.ADMIN]: {
    code: ACTOR_CODES.ADMIN,
    label: 'Quản trị viên',
    shortLabel: 'Quản trị',
    roleSummary: 'Quản trị Hệ thống',
    dbSource: 'NHANVIEN + VAITRO (VT05)',
    roleId: 'VT05',
    defaultRoute: '/admin/dashboard',
    badgeClass: 'ds-badge-neutral',
    description: 'Quản lý cơ cấu bộ phận, vai trò, danh mục nghiệp vụ và tra cứu nhật ký xử lý hệ thống.',
    menu: [
      { id: 'QT-DASH-01', label: 'Tổng quan Hệ thống', path: '/admin/dashboard', icon: 'dashboard', implemented: true },
      { id: 'QT-LC-LIST', label: 'Tra cứu hồ sơ L/C', path: '/admin/applications', icon: 'folder', implemented: true },
      { id: 'QT-ORG-01', label: 'Quản lý nhân viên', path: '/admin/employees', icon: 'users', implemented: true },
      { id: 'QT-ORG-02', label: 'Bộ phận & Vai trò', path: '/admin/organization', icon: 'users', implemented: true },
      { id: 'QT-CAT-01', label: 'Danh mục nghiệp vụ', path: '/admin/master-data', icon: 'layers', implemented: true },
      { id: 'QT-PARTY-01', label: 'Khách hàng & Ngân hàng', path: '/admin/parties', icon: 'building', implemented: true },
      { id: 'QT-AUDIT-01', label: 'Tra cứu & Lịch sử xử lý', path: '/admin/audit-logs', icon: 'history', implemented: true },
      { id: 'QT-REPORT-01', label: 'Báo cáo & Thống kê', path: '/admin/reports', icon: 'chart', implemented: true },
      { id: 'QT-NOTIF-01', label: 'Trung tâm thông báo', path: '/admin/notifications', icon: 'bell', implemented: true },
    ],
  },
};

export const ACTOR_LIST = Object.values(ACTORS);
