import { escapeHtml } from '../utils/format.js';
import { iconSvg } from '../utils/icons.js';
import { renderEmptyState, renderErrorState, renderLoadingState } from './state-view.js';

/**
 * Render bảng dữ liệu chuẩn Enterprise có tìm kiếm, lọc trạng thái, phân trang
 * và hỗ trợ đầy đủ 4 trạng thái: loading, empty, error, data.
 */
export function renderDataTableCard({
  idPrefix = 'table',
  title = 'Danh sách',
  subtitle = '',
  searchValue = '',
  searchPlaceholder = 'Tìm theo mã hồ sơ, doanh nghiệp, hợp đồng…',
  statusFilterValue = 'ALL',
  statusOptions = [],
  showStatusFilter = true,
  viewMode = 'table',
  columns = [],
  rows = [],
  meta = { page: 1, pageSize: 5, totalItems: 0, totalPages: 0 },
  state = 'ready', // loading | error | ready
  errorMessage = '',
  emptyTitle = 'Không có hồ sơ phù hợp',
  emptyDescription = 'Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc trạng thái để xem thêm kết quả.',
  headerExtraHtml = '',
}) {
  const viewToggleHtml = `
    <div class="ds-view-toggle" role="group" aria-label="Chế độ hiển thị danh sách">
      <button
        type="button"
        id="${escapeHtml(idPrefix)}-view-table"
        class="ds-btn ds-btn-sm ${viewMode === 'table' ? 'ds-btn-primary' : 'ds-btn-secondary'}"
        aria-pressed="${viewMode === 'table'}"
      >Dạng bảng</button>
      <button
        type="button"
        id="${escapeHtml(idPrefix)}-view-cards"
        class="ds-btn ds-btn-sm ${viewMode === 'cards' ? 'ds-btn-primary' : 'ds-btn-secondary'}"
        aria-pressed="${viewMode === 'cards'}"
      >Dạng thẻ</button>
    </div>`;

  const statusSelectHtml = showStatusFilter
    ? `
      <div class="w-full sm:w-56">
        <label for="${escapeHtml(idPrefix)}-status" class="sr-only">Lọc theo trạng thái</label>
        <select id="${escapeHtml(idPrefix)}-status" class="ds-select">
          <option value="ALL" ${statusFilterValue === 'ALL' ? 'selected' : ''}>Tất cả trạng thái</option>
          ${statusOptions
            .map(
              (st) => `
            <option value="${escapeHtml(st.maTrangThai)}" ${
                statusFilterValue === st.maTrangThai ? 'selected' : ''
              }>${escapeHtml(st.tenTrangThai)}</option>`
            )
            .join('')}
        </select>
      </div>`
    : '';

  let bodyHtml = '';
  if (state === 'loading') {
    bodyHtml = renderLoadingState('Đang tải dữ liệu từ máy chủ…');
  } else if (state === 'error') {
    bodyHtml = renderErrorState({
      title: 'Không thể tải danh sách',
      message: errorMessage || 'Hệ thống đang xảy ra lỗi. Vui lòng thử lại.',
      retryId: `${idPrefix}-retry`,
    });
  } else if (!rows || rows.length === 0) {
    bodyHtml = renderEmptyState({
      title: emptyTitle,
      description: emptyDescription,
      actionHtml:
        searchValue || (statusFilterValue && statusFilterValue !== 'ALL')
          ? `<button type="button" id="${escapeHtml(idPrefix)}-reset-filter" class="ds-btn ds-btn-secondary ds-btn-sm">Xóa bộ lọc</button>`
          : '',
    });
  } else {
    const renderCell = (column, row) =>
      column.render ? column.render(row) : escapeHtml(row[column.key] ?? '—');

    if (viewMode === 'cards') {
      const titleColumn = columns[0];
      const detailColumns = columns.slice(1).filter((column) => column.cardRole !== 'action');
      const actionColumn = columns.find((column) => column.cardRole === 'action');

      bodyHtml = `
        <section class="ds-data-card-grid" aria-label="Danh sách hồ sơ dạng thẻ">
          ${rows
            .map(
              (row) => `
            <article class="ds-data-card">
              <header class="ds-data-card-header">
                <div class="min-w-0">
                  <p class="ds-data-card-title">${titleColumn ? renderCell(titleColumn, row) : '—'}</p>
                  ${titleColumn ? `<p class="ds-data-card-label">${escapeHtml(titleColumn.label)}</p>` : ''}
                </div>
                ${actionColumn ? `<div class="ds-data-card-action">${renderCell(actionColumn, row)}</div>` : ''}
              </header>
              <dl class="ds-data-card-details">
                ${detailColumns
                  .map(
                    (column) => `
                  <div class="ds-data-card-field ${column.cardSpan === 'full' ? 'ds-data-card-field--full' : ''}">
                    <dt>${escapeHtml(column.label)}</dt>
                    <dd>${renderCell(column, row)}</dd>
                  </div>`
                  )
                  .join('')}
              </dl>
            </article>`
            )
            .join('')}
        </section>`;
    } else {
      bodyHtml = `
        <div class="ds-table-wrap">
          <table class="ds-table">
            <thead>
              <tr>
                ${columns.map((col) => `<th scope="col" class="${col.align === 'right' ? 'text-right' : ''}">${escapeHtml(col.label)}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${rows
                .map(
                  (row) => `
                <tr>
                  ${columns
                    .map(
                      (col) =>
                        `<td class="${col.align === 'right' ? 'text-right' : ''}">${renderCell(col, row)}</td>`
                    )
                    .join('')}
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `;
    }
  }

  const totalItems = meta?.totalItems || 0;
  const page = meta?.page || 1;
  const totalPages = meta?.totalPages || 0;
  const paginationHtml =
    state === 'ready' && totalItems > 0
      ? `
      <div class="px-5 py-3.5 border-t border-line flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-surface">
        <p class="text-xs text-ink-secondary tabular-nums">
          Hiển thị trang <span class="font-semibold text-ink">${page}</span> / <span class="font-semibold text-ink">${totalPages}</span>
          (${totalItems} bản ghi)
        </p>
        <div class="flex items-center gap-2">
          <button
            type="button"
            id="${escapeHtml(idPrefix)}-prev-page"
            class="ds-btn ds-btn-secondary ds-btn-sm"
            ${page <= 1 ? 'disabled' : ''}
          >
            ${iconSvg('chevronLeft', 'w-3.5 h-3.5')}
            <span>Trước</span>
          </button>
          <button
            type="button"
            id="${escapeHtml(idPrefix)}-next-page"
            class="ds-btn ds-btn-secondary ds-btn-sm"
            ${page >= totalPages ? 'disabled' : ''}
          >
            <span>Sau</span>
            ${iconSvg('chevronRight', 'w-3.5 h-3.5')}
          </button>
        </div>
      </div>`
      : '';

  return `
    <section class="ds-card overflow-hidden">
      <div class="p-5 border-b border-line flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div class="min-w-0">
          <h2 class="text-base font-bold text-ink">${escapeHtml(title)}</h2>
          ${subtitle ? `<p class="text-xs text-ink-secondary mt-0.5">${escapeHtml(subtitle)}</p>` : ''}
        </div>
        <div class="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5">
          <div class="relative w-full sm:w-72">
            <label for="${escapeHtml(idPrefix)}-search" class="sr-only">${escapeHtml(searchPlaceholder)}</label>
            <span class="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none">
              ${iconSvg('search', 'w-4 h-4')}
            </span>
            <input
              id="${escapeHtml(idPrefix)}-search"
              type="search"
              value="${escapeHtml(searchValue)}"
              placeholder="${escapeHtml(searchPlaceholder)}"
              autocomplete="off"
              class="ds-input pl-9"
            />
          </div>
          ${statusSelectHtml}
          ${viewToggleHtml}
          ${headerExtraHtml}
        </div>
      </div>
      ${bodyHtml}
      ${paginationHtml}
    </section>
  `;
}

export function bindDataTableEvents({
  idPrefix = 'table',
  onSearch,
  onStatusChange,
  onPrevPage,
  onNextPage,
  onViewModeChange,
  onRetry,
  onResetFilter,
}) {
  const searchInput = document.getElementById(`${idPrefix}-search`);
  if (searchInput && onSearch) {
    let timer = null;
    searchInput.addEventListener('input', (e) => {
      clearTimeout(timer);
      const val = e.target.value;
      timer = setTimeout(() => onSearch(val), 200);
    });
  }

  const statusSelect = document.getElementById(`${idPrefix}-status`);
  if (statusSelect && onStatusChange) {
    statusSelect.addEventListener('change', (e) => onStatusChange(e.target.value));
  }

  if (onViewModeChange) {
    document.getElementById(`${idPrefix}-view-table`)?.addEventListener('click', () => onViewModeChange('table'));
    document.getElementById(`${idPrefix}-view-cards`)?.addEventListener('click', () => onViewModeChange('cards'));
  }

  document.getElementById(`${idPrefix}-prev-page`)?.addEventListener('click', () => onPrevPage?.());
  document.getElementById(`${idPrefix}-next-page`)?.addEventListener('click', () => onNextPage?.());
  document.getElementById(`${idPrefix}-retry`)?.addEventListener('click', () => onRetry?.());
  document.getElementById(`${idPrefix}-reset-filter`)?.addEventListener('click', () => onResetFilter?.());
}
