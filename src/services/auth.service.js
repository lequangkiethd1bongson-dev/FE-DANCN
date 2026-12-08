/**
 * Auth Service (Mock Authentication cho Giai đoạn 1).
 * Lưu ý: Database hiện chưa có bảng TAIKHOAN.
 * Phiên mock được giữ trong sessionStorage chỉ để hỗ trợ kiểm thử điều hướng 5 Actor khi reload trang,
 * không coi sessionStorage là cơ sở dữ liệu nghiệp vụ.
 */

import { ACTORS, ACTOR_CODES } from '../constants/actors.js';
import { MOCK_BO_PHAN, MOCK_KHACH_HANG_DN, MOCK_NHAN_VIEN } from '../mocks/db.mock.js';
import { createErrorResponse, createSuccessResponse, simulateMockRequest } from './api-client.js';

const SESSION_KEY = 'is063_mock_session_v1';

export const MOCK_ACCOUNTS = [
  {
    username: 'khachhang@minhphat.vn',
    actorCode: ACTOR_CODES.CUSTOMER,
    entityId: 'KHDN001',
    displayName: 'Võ Thành Long',
    orgName: MOCK_KHACH_HANG_DN[0].tenDoanhNghiep,
    department: 'Khách hàng Doanh nghiệp',
    email: MOCK_KHACH_HANG_DN[0].email,
  },
  {
    username: 'tradeops@bank-is063.vn',
    actorCode: ACTOR_CODES.TRADE_OPS,
    entityId: 'NV001',
    displayName: MOCK_NHAN_VIEN[0].hoTen,
    orgName: MOCK_BO_PHAN[0].tenBoPhan,
    department: 'BP01 – Thanh toán Quốc tế',
    email: MOCK_NHAN_VIEN[0].email,
  },
  {
    username: 'tindung@bank-is063.vn',
    actorCode: ACTOR_CODES.CREDIT,
    entityId: 'NV002',
    displayName: MOCK_NHAN_VIEN[1].hoTen,
    orgName: MOCK_BO_PHAN[1].tenBoPhan,
    department: 'BP02 – Tín dụng Doanh nghiệp',
    email: MOCK_NHAN_VIEN[1].email,
  },
  {
    username: 'quanly@bank-is063.vn',
    actorCode: ACTOR_CODES.MANAGER,
    entityId: 'NV003',
    displayName: MOCK_NHAN_VIEN[2].hoTen,
    orgName: MOCK_BO_PHAN[2].tenBoPhan,
    department: 'BP03 – Ban Phê duyệt',
    email: MOCK_NHAN_VIEN[2].email,
  },
  {
    username: 'admin@bank-is063.vn',
    actorCode: ACTOR_CODES.ADMIN,
    entityId: 'NV004',
    displayName: MOCK_NHAN_VIEN[3].hoTen,
    orgName: MOCK_BO_PHAN[3].tenBoPhan,
    department: 'BP04 – Quản trị Hệ thống',
    email: MOCK_NHAN_VIEN[3].email,
  },
];

let memorySession = null;

function persistSession(session) {
  memorySession = session;
  try {
    if (session) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
      sessionStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Fallback gracefully if sessionStorage is unavailable
  }
}

export function getStoredSession() {
  if (memorySession) return memorySession;
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    memorySession = JSON.parse(raw);
    return memorySession;
  } catch {
    return null;
  }
}

/**
 * POST /api/v1/auth/login (Mock)
 */
export async function login({ username, password, actorCode }, options = {}) {
  return simulateMockRequest(() => {
    const details = [];
    const cleanUser = (username || '').trim();

    if (!cleanUser) {
      details.push({
        field: 'username',
        code: 'REQUIRED',
        message: 'Tên đăng nhập hoặc email không được để trống.',
      });
    }
    if (!password || password.length < 6) {
      details.push({
        field: 'password',
        code: 'MIN_LENGTH',
        message: 'Mật khẩu phải có ít nhất 6 ký tự.',
      });
    }
    if (!actorCode || !ACTORS[actorCode]) {
      details.push({
        field: 'actorCode',
        code: 'INVALID_ENUM',
        message: 'Vui lòng chọn vai trò đăng nhập hợp lệ.',
      });
    }

    if (details.length > 0) {
      throw createErrorResponse({
        httpStatus: 422,
        code: 'VALIDATION_ERROR',
        message: 'Thông tin đăng nhập chưa hợp lệ.',
        details,
      });
    }

    const matchedAccount = MOCK_ACCOUNTS.find(
      (acc) => acc.actorCode === actorCode && acc.username.toLowerCase() === cleanUser.toLowerCase()
    );

    if (!matchedAccount || password !== 'Password@123') {
      throw createErrorResponse({
        httpStatus: 401,
        code: 'UNAUTHENTICATED',
        message: 'Thông tin đăng nhập không chính xác.',
      });
    }

    const sessionData = {
      accessToken: `mock-jwt-${matchedAccount.actorCode.toLowerCase()}-${Date.now().toString(36)}`,
      tokenType: 'Bearer',
      expiresIn: 3600,
      user: {
        entityId: matchedAccount.entityId,
        username: cleanUser,
        displayName: matchedAccount.displayName,
        email: matchedAccount.email,
        orgName: matchedAccount.orgName,
        department: matchedAccount.department,
        actorCode: matchedAccount.actorCode,
        actorLabel: ACTORS[matchedAccount.actorCode].label,
        roleId: ACTORS[matchedAccount.actorCode].roleId,
      },
    };

    persistSession(sessionData);
    return createSuccessResponse(sessionData, 'Đăng nhập hệ thống thành công.');
  }, options);
}

/**
 * GET /api/v1/auth/me (Mock)
 */
export async function getCurrentSession(options = {}) {
  return simulateMockRequest(() => {
    const current = getStoredSession();
    if (!current) {
      throw createErrorResponse({
        httpStatus: 401,
        code: 'UNAUTHENTICATED',
        message: 'Phiên đăng nhập đã hết hạn hoặc chưa đăng nhập.',
      });
    }
    return createSuccessResponse(current, 'Lấy thông tin phiên làm việc thành công.');
  }, { delay: 80, ...options });
}

/**
 * POST /api/v1/auth/logout (Mock)
 */
export async function logout(options = {}) {
  return simulateMockRequest(() => {
    persistSession(null);
    return createSuccessResponse({ loggedOut: true }, 'Đã đăng xuất khỏi hệ thống.');
  }, { delay: 120, ...options });
}
