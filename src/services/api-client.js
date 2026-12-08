/**
 * Chuẩn hóa lớp giao tiếp API & Mock Envelope theo đặc tả README.md.
 * Hỗ trợ mô phỏng độ trễ và các trạng thái lỗi (Network Error, 403, 500, Empty) để QA kiểm thử.
 */

export const MOCK_DELAY_MS = 220;

export function createSuccessResponse(data, message = 'Thao tác thành công.', meta = null) {
  return {
    success: true,
    message,
    data,
    meta,
  };
}

export function createErrorResponse({
  httpStatus = 400,
  code = 'VALIDATION_ERROR',
  message = 'Dữ liệu không hợp lệ.',
  details = [],
}) {
  const err = new Error(message);
  err.httpStatus = httpStatus;
  err.payload = {
    success: false,
    message,
    error: {
      code,
      details,
    },
    traceId: `mock-req-${Date.now().toString(36)}`,
  };
  return err;
}

export async function simulateMockRequest(handler, { delay = MOCK_DELAY_MS, simulateMode = null } = {}) {
  await new Promise((resolve) => setTimeout(resolve, delay));

  if (simulateMode === 'NETWORK_ERROR') {
    const netErr = new Error('Không thể kết nối máy chủ. Kiểm tra mạng và thử lại.');
    netErr.isNetworkError = true;
    throw netErr;
  }

  if (simulateMode === 'SERVER_500') {
    throw createErrorResponse({
      httpStatus: 500,
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Hệ thống đang xảy ra lỗi. Vui lòng thử lại sau.',
    });
  }

  if (simulateMode === 'FORBIDDEN_403') {
    throw createErrorResponse({
      httpStatus: 403,
      code: 'FORBIDDEN',
      message: 'Bạn không có quyền thực hiện thao tác này.',
    });
  }

  return handler();
}
