import { escapeHtml } from '../utils/format.js';
import { iconSvg } from '../utils/icons.js';

export function renderLoadingState(message = 'Đang tải dữ liệu…') {
  return `
    <div class="p-6 space-y-4" role="status" aria-live="polite" aria-label="${escapeHtml(message)}">
      <div class="flex items-center justify-between">
        <div class="ds-skeleton h-5 w-48"></div>
        <div class="ds-skeleton h-5 w-24"></div>
      </div>
      <div class="space-y-3">
        <div class="ds-skeleton h-11 w-full"></div>
        <div class="ds-skeleton h-11 w-full"></div>
        <div class="ds-skeleton h-11 w-full"></div>
        <div class="ds-skeleton h-11 w-4/5"></div>
      </div>
      <p class="text-xs text-ink-muted">${escapeHtml(message)}</p>
    </div>
  `;
}

export function renderEmptyState({
  title = 'Chưa có dữ liệu phù hợp',
  description = 'Không tìm thấy bản ghi nào khớp với bộ lọc hiện tại.',
  actionHtml = '',
} = {}) {
  return `
    <div class="py-12 px-6 text-center flex flex-col items-center justify-center">
      <div class="w-12 h-12 rounded-full bg-surface-subtle text-ink-muted flex items-center justify-center mb-3">
        ${iconSvg('inbox', 'w-6 h-6')}
      </div>
      <h3 class="text-sm font-semibold text-ink">${escapeHtml(title)}</h3>
      <p class="mt-1 text-xs text-ink-secondary max-w-md leading-relaxed">${escapeHtml(description)}</p>
      ${actionHtml ? `<div class="mt-4">${actionHtml}</div>` : ''}
    </div>
  `;
}

export function renderErrorState({
  title = 'Không thể tải dữ liệu',
  message = 'Hệ thống đang xảy ra lỗi. Vui lòng thử lại.',
  retryId = 'btn-retry-fetch',
} = {}) {
  return `
    <div class="py-12 px-6 text-center flex flex-col items-center justify-center" role="alert">
      <div class="w-12 h-12 rounded-full bg-status-error-bg text-status-error flex items-center justify-center mb-3">
        ${iconSvg('xCircle', 'w-6 h-6')}
      </div>
      <h3 class="text-sm font-semibold text-ink">${escapeHtml(title)}</h3>
      <p class="mt-1 text-xs text-ink-secondary max-w-md leading-relaxed">${escapeHtml(message)}</p>
      <button type="button" id="${escapeHtml(retryId)}" class="ds-btn ds-btn-secondary ds-btn-sm mt-4">
        ${iconSvg('refresh', 'w-3.5 h-3.5')}
        <span>Thử lại</span>
      </button>
    </div>
  `;
}
