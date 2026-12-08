import { renderBadge, renderStatusBadge } from '../components/badge.js';
import { bindDataTableEvents, renderDataTableCard } from '../components/data-table.js';
import { openConfirmModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { ACTOR_CODES, ACTORS } from '../constants/actors.js';
import {
  getAdminDashboard,
  getCreditDashboard,
  getCustomerDashboard,
  getManagerDashboard,
  getTradeOpsDashboard,
} from '../services/dashboard.service.js';
import { escapeHtml, formatCurrency, formatDate, formatDateTime, formatNumber, formatPercent } from '../utils/format.js';
import { iconSvg } from '../utils/icons.js';

const dashboardViewState = new Map();

function renderKpiGrid(cards, animate = false) {
  return `
    <section aria-label="Thống kê tổng quan" class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 ${animate ? 'kpi-stagger' : ''}">
      ${cards
        .map(
          (card) => `
        <article class="ds-card p-5 flex flex-col justify-between gap-3">
          <div class="flex items-start justify-between gap-3">
            <p class="text-xs font-semibold text-ink-secondary">${escapeHtml(card.label)}</p>
            <span class="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${card.iconBg || 'bg-primary-soft text-primary'}">
              ${iconSvg(card.icon || 'chart', 'w-4 h-4')}
            </span>
          </div>
          <div>
            <p class="text-2xl font-bold text-ink tabular-nums">${escapeHtml(card.value)}</p>
            ${card.hint ? `<p class="mt-1 text-xs text-ink-muted">${escapeHtml(card.hint)}</p>` : ''}
          </div>
        </article>`
        )
        .join('')}
    </section>
  `;
}

function renderQaStateToolbar(currentSimMode) {
  return `
    <div class="flex items-center gap-2">
      <label for="qa-state-select" class="sr-only">Mô phỏng trạng thái dữ liệu</label>
      <select id="qa-state-select" class="ds-select h-9 text-xs w-48">
        <option value="NORMAL" ${currentSimMode === 'NORMAL' ? 'selected' : ''}>Dữ liệu Mock bình thường</option>
        <option value="EMPTY" ${currentSimMode === 'EMPTY' ? 'selected' : ''}>Mô phỏng Empty State</option>
        <option value="NETWORK_ERROR" ${currentSimMode === 'NETWORK_ERROR' ? 'selected' : ''}>Mô phỏng Lỗi mạng</option>
        <option value="FORBIDDEN_403" ${currentSimMode === 'FORBIDDEN_403' ? 'selected' : ''}>Mô phỏng HTTP 403</option>
      </select>
    </div>
  `;
}

function openQuickSummaryModal(row) {
  openConfirmModal({
    title: `Tóm tắt hồ sơ ${row.requestId}`,
    description: 'Thông tin tóm tắt từ Mock Service (Màn hình Chi tiết hồ sơ đầy đủ sẽ được mở ở giai đoạn tiếp theo).',
    details: [
      { label: 'Doanh nghiệp', value: row.customerName },
      { label: 'Bên thụ hưởng', value: `${row.beneficiaryName} (${row.beneficiaryCountry})` },
      { label: 'Hợp đồng ngoại thương', value: row.contractNumber },
      { label: 'Loại L/C', value: row.lcTypeName },
      { label: 'Giá trị đề nghị', value: formatCurrency(row.requestedAmount, row.currency) },
      { label: 'Tỷ lệ ký quỹ đề nghị', value: formatPercent(row.requestedDepositRate) },
      { label: 'Trạng thái hiện tại', value: row.statusName },
    ],
    confirmLabel: 'Đã xem',
    cancelLabel: 'Đóng',
    onConfirm: async () => {},
  });
}

/**
 * Controller chung render Dashboard phù hợp với từng Actor (1 trong 5 Actor).
 */
export async function mountActorDashboard({ session, renderShell }) {
  const actorCode = session.user.actorCode;
  const actorMeta = ACTORS[actorCode];
  const viewStateKey = `${actorCode}:${session.user.entityId}`;

  const queryState = dashboardViewState.get(viewStateKey) || {
    search: '',
    statusId: 'ALL',
    page: 1,
    pageSize: 5,
    viewMode: 'table',
    qaMode: 'NORMAL', // NORMAL | EMPTY | NETWORK_ERROR | FORBIDDEN_403
  };
  dashboardViewState.set(viewStateKey, queryState);

  let latestPayload = null;
  let shouldAnimateKpis = false;
  let hasAnimatedKpis = false;
  const renderDashboardKpis = (cards) => {
    const animate = shouldAnimateKpis && !hasAnimatedKpis;
    if (animate) hasAnimatedKpis = true;
    return renderKpiGrid(cards, animate);
  };

  const fetchForActor = async () => {
    const options = {
      simulateEmpty: queryState.qaMode === 'EMPTY',
      simulateMode: ['NETWORK_ERROR', 'FORBIDDEN_403'].includes(queryState.qaMode) ? queryState.qaMode : null,
    };

    switch (actorCode) {
      case ACTOR_CODES.CUSTOMER:
        return getCustomerDashboard(
          {
            customerId: session.user.entityId,
            search: queryState.search,
            statusId: queryState.statusId,
            page: queryState.page,
            pageSize: queryState.pageSize,
          },
          options
        );
      case ACTOR_CODES.TRADE_OPS:
        return getTradeOpsDashboard(queryState, options);
      case ACTOR_CODES.CREDIT:
        return getCreditDashboard(queryState, options);
      case ACTOR_CODES.MANAGER:
        return getManagerDashboard(queryState, options);
      case ACTOR_CODES.ADMIN:
        return getAdminDashboard(queryState, options);
      default:
        return getCustomerDashboard(queryState, options);
    }
  };

  const buildViewConfig = (status, data, meta, errorMsg) => {
    shouldAnimateKpis = status === 'ready';
    const qaExtra = renderQaStateToolbar(queryState.qaMode);

    if (actorCode === ACTOR_CODES.CUSTOMER) {
      const k = data?.kpis || {};
      const kpisHtml = renderDashboardKpis([
        { label: 'Tổng hồ sơ mở L/C', value: formatNumber(k.totalRequests ?? 0), hint: 'Thuộc doanh nghiệp hiện tại', icon: 'folder' },
        { label: 'Đang xử lý tại ngân hàng', value: formatNumber(k.inProgressCount ?? 0), hint: 'Từ tiếp nhận đến chờ phát hành', icon: 'inbox', iconBg: 'bg-status-info-bg text-status-info' },
        { label: 'Cần bổ sung chứng từ', value: formatNumber(k.supplementRequiredCount ?? 0), hint: 'Cần phản hồi đúng hạn', icon: 'alert', iconBg: 'bg-status-warning-bg text-status-warning' },
        {
          label: `Hạn mức còn lại (${k.creditLimitCurrency || 'USD'})`,
          value: formatCurrency(k.creditLimitRemaining ?? 0, k.creditLimitCurrency || 'USD'),
          hint: `Tổng hạn mức: ${formatCurrency(k.creditLimitTotal ?? 0, k.creditLimitCurrency || 'USD')}`,
          icon: 'shield-check',
          iconBg: 'bg-status-success-bg text-status-success',
        },
      ]);

      const supplementBanner =
        data?.pendingSupplements?.length > 0
          ? `
          <div class="rounded-lg border border-status-warning-border bg-status-warning-bg px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div class="flex items-start gap-3">
              <span class="text-status-warning mt-0.5">${iconSvg('alert', 'w-5 h-5')}</span>
              <div>
                <p class="text-sm font-semibold text-ink">Có ${data.pendingSupplements.length} yêu cầu bổ sung chứng từ cần xử lý</p>
                <p class="text-xs text-ink-secondary mt-0.5">${escapeHtml(data.pendingSupplements[0].noiDungYeuCau)}</p>
              </div>
            </div>
            <a href="#/customer/documents" class="ds-btn ds-btn-secondary ds-btn-sm shrink-0">Xem phân hệ bổ sung (GĐ2)</a>
          </div>`
          : '';

      const tableHtml = renderDataTableCard({
        idPrefix: 'dash-table',
        title: 'Hồ sơ L/C gần đây của doanh nghiệp',
        subtitle: 'Dữ liệu lọc theo MaKHDN đang đăng nhập (bảng HOSOLC)',
        searchValue: queryState.search,
        statusFilterValue: queryState.statusId,
        viewMode: queryState.viewMode,
        statusOptions: data?.statuses || [],
        rows: data?.items || [],
        meta,
        state: status,
        errorMessage: errorMsg,
        headerExtraHtml: qaExtra,
        columns: [
          {
            label: 'Mã hồ sơ',
            render: (r) => `<span class="font-mono text-xs font-semibold text-primary" translate="no">${escapeHtml(r.requestId)}</span>`,
          },
          {
            label: 'Bên thụ hưởng',
            render: (r) => `
              <div class="min-w-0">
                <p class="font-medium text-ink truncate max-w-[240px]">${escapeHtml(r.beneficiaryName)}</p>
                <p class="text-xs text-ink-muted">${escapeHtml(r.contractNumber)}</p>
              </div>`,
          },
          { label: 'Loại L/C', render: (r) => `<span class="text-xs text-ink-secondary">${escapeHtml(r.lcTypeName)}</span>` },
          {
            label: 'Số tiền đề nghị',
            align: 'right',
            render: (r) => `<span class="font-mono text-xs font-semibold tabular-nums">${escapeHtml(formatCurrency(r.requestedAmount, r.currency))}</span>`,
          },
          { label: 'Trạng thái', render: (r) => renderStatusBadge(r.statusId, r.statusName) },
          {
            label: 'Thao tác',
            align: 'right',
            cardRole: 'action',
            render: (r) =>
              `<button type="button" data-quick-view="${escapeHtml(r.requestId)}" class="ds-btn ds-btn-ghost ds-btn-sm">Xem tóm tắt</button>`,
          },
        ],
      });

      return {
        title: 'Tổng quan hồ sơ mở L/C',
        subtitle: `${data?.customer?.companyName || session.user.orgName} • MST: ${data?.customer?.taxCode || '—'}`,
        body: `${kpisHtml}${supplementBanner}${tableHtml}`,
      };
    }

    if (actorCode === ACTOR_CODES.TRADE_OPS) {
      const k = data?.kpis || {};
      const kpisHtml = renderDashboardKpis([
        { label: 'Chờ tiếp nhận (TT02)', value: formatNumber(k.waitingIntakeCount ?? 0), hint: 'Hồ sơ khách hàng vừa nộp', icon: 'inbox', iconBg: 'bg-status-info-bg text-status-info' },
        { label: 'Đang kiểm tra chứng từ', value: formatNumber(k.checkingDocsCount ?? 0), hint: 'Đối chiếu bộ chứng từ gốc', icon: 'document' },
        { label: 'Đang chờ bổ sung', value: formatNumber(k.supplementWaitingCount ?? 0), hint: 'Đã gửi yêu cầu tới doanh nghiệp', icon: 'alert', iconBg: 'bg-status-warning-bg text-status-warning' },
        { label: 'Sẵn sàng phát hành (TT07)', value: formatNumber(k.readyToIssueCount ?? 0), hint: `Đã phát hành: ${k.issuedCount ?? 0} L/C`, icon: 'shield-check', iconBg: 'bg-status-success-bg text-status-success' },
      ]);

      const tableHtml = renderDataTableCard({
        idPrefix: 'dash-table',
        title: 'Hàng đợi xử lý hồ sơ Trade Ops',
        subtitle: 'Các hồ sơ đã nộp chính thức trên toàn ngân hàng (loại trừ bản nháp)',
        searchValue: queryState.search,
        statusFilterValue: queryState.statusId,
        viewMode: queryState.viewMode,
        statusOptions: data?.statuses || [],
        rows: data?.items || [],
        meta,
        state: status,
        errorMessage: errorMsg,
        headerExtraHtml: qaExtra,
        columns: [
          { label: 'Mã hồ sơ', render: (r) => `<span class="font-mono text-xs font-semibold text-primary" translate="no">${escapeHtml(r.requestId)}</span>` },
          {
            label: 'Khách hàng doanh nghiệp',
            render: (r) => `
              <div>
                <p class="font-medium text-ink max-w-[240px] truncate">${escapeHtml(r.customerName)}</p>
                <p class="text-xs text-ink-muted">${escapeHtml(r.beneficiaryName)}</p>
              </div>`,
          },
          { label: 'Số tiền', align: 'right', render: (r) => `<span class="font-mono text-xs font-semibold tabular-nums">${escapeHtml(formatCurrency(r.requestedAmount, r.currency))}</span>` },
          { label: 'Ngày nộp', render: (r) => `<span class="text-xs text-ink-secondary tabular-nums">${escapeHtml(formatDate(r.submittedAt))}</span>` },
          { label: 'Trạng thái', render: (r) => renderStatusBadge(r.statusId, r.statusName) },
          {
            label: 'Thao tác',
            align: 'right',
            cardRole: 'action',
            render: (r) => `<button type="button" data-quick-view="${escapeHtml(r.requestId)}" class="ds-btn ds-btn-ghost ds-btn-sm">Xem tóm tắt</button>`,
          },
        ],
      });

      return {
        title: 'Tổng quan tác nghiệp Trade Ops',
        subtitle: 'Theo dõi tiếp nhận hồ sơ, kiểm tra chứng từ, thu ký quỹ/phí và phát hành điện L/C.',
        body: `${kpisHtml}${tableHtml}`,
      };
    }

    if (actorCode === ACTOR_CODES.CREDIT) {
      const k = data?.kpis || {};
      const kpisHtml = renderDashboardKpis([
        { label: 'Cần thẩm định tín dụng', value: formatNumber(k.pendingAppraisalCount ?? 0), hint: 'Hồ sơ đang ở trạng thái TT05', icon: 'scale', iconBg: 'bg-status-warning-bg text-status-warning' },
        { label: 'Đã trình Cấp quản lý', value: formatNumber(k.submittedForApprovalCount ?? 0), hint: 'Chờ kết quả phê duyệt', icon: 'document', iconBg: 'bg-status-info-bg text-status-info' },
        { label: 'Đã được phê duyệt', value: formatNumber(k.approvedCount ?? 0), hint: 'Đủ điều kiện chuyển ký quỹ', icon: 'check-circle', iconBg: 'bg-status-success-bg text-status-success' },
        { label: 'Hạn mức đang hiệu lực', value: formatNumber(k.activeLimitsCount ?? 0), hint: `Sắp hết hạn: ${k.expiringLimitsCount ?? 0} hạn mức`, icon: 'building' },
      ]);

      const tableHtml = renderDataTableCard({
        idPrefix: 'dash-table',
        title: 'Danh sách hồ sơ thuộc luồng Thẩm định Tín dụng',
        subtitle: 'Đối chiếu bảng HOSOLC và HANMUC của khách hàng doanh nghiệp',
        searchValue: queryState.search,
        statusFilterValue: queryState.statusId,
        viewMode: queryState.viewMode,
        statusOptions: data?.statuses || [],
        rows: data?.items || [],
        meta,
        state: status,
        errorMessage: errorMsg,
        headerExtraHtml: qaExtra,
        columns: [
          { label: 'Mã hồ sơ', render: (r) => `<span class="font-mono text-xs font-semibold text-primary" translate="no">${escapeHtml(r.requestId)}</span>` },
          { label: 'Doanh nghiệp', render: (r) => `<p class="font-medium text-ink max-w-[240px] truncate">${escapeHtml(r.customerName)}</p>` },
          { label: 'Hạn mức gắn kết', render: (r) => `<span class="font-mono text-xs text-ink-secondary">${escapeHtml(r.creditLimitId || '—')}</span>` },
          { label: 'Số tiền đề nghị', align: 'right', render: (r) => `<span class="font-mono text-xs font-semibold tabular-nums">${escapeHtml(formatCurrency(r.requestedAmount, r.currency))}</span>` },
          { label: 'Ký quỹ đề nghị', align: 'right', render: (r) => `<span class="font-mono text-xs tabular-nums">${escapeHtml(formatPercent(r.requestedDepositRate))}</span>` },
          { label: 'Trạng thái', render: (r) => renderStatusBadge(r.statusId, r.statusName) },
          {
            label: 'Thao tác',
            align: 'right',
            cardRole: 'action',
            render: (r) => `<button type="button" data-quick-view="${escapeHtml(r.requestId)}" class="ds-btn ds-btn-ghost ds-btn-sm">Xem tóm tắt</button>`,
          },
        ],
      });

      return {
        title: 'Tổng quan Thẩm định Tín dụng',
        subtitle: 'Kiểm tra hạn mức, điều kiện ký quỹ và lập đề xuất trình cấp có thẩm quyền.',
        body: `${kpisHtml}${tableHtml}`,
      };
    }

    if (actorCode === ACTOR_CODES.MANAGER) {
      const k = data?.kpis || {};
      const kpisHtml = renderDashboardKpis([
        { label: 'Hồ sơ chờ phê duyệt (TT06)', value: formatNumber(k.pendingApprovalCount ?? 0), hint: `Tổng giá trị USD chờ duyệt: ${formatCurrency(k.pendingVolumeUsd ?? 0, 'USD')}`, icon: 'check-circle', iconBg: 'bg-accent-soft text-accent' },
        { label: 'Đã duyệt – Chờ phát hành', value: formatNumber(k.approvedAwaitingIssueCount ?? 0), hint: 'Đang thu ký quỹ & phí mở L/C', icon: 'shield-check', iconBg: 'bg-status-success-bg text-status-success' },
        { label: 'Tổng L/C đã phát hành', value: formatNumber(k.issuedTotalCount ?? 0), hint: 'Đã phát hành điện MT700', icon: 'chart' },
        { label: 'Hồ sơ đã từ chối', value: formatNumber(k.rejectedCount ?? 0), hint: 'Lưu lý do tại bảng PHEDUYET', icon: 'xCircle', iconBg: 'bg-status-error-bg text-status-error' },
      ]);

      const tableHtml = renderDataTableCard({
        idPrefix: 'dash-table',
        title: 'Hồ sơ trình Cấp quản lý xem xét & phê duyệt',
        subtitle: 'Dữ liệu tổng hợp từ HOSOLC và PHEDUYET',
        searchValue: queryState.search,
        statusFilterValue: queryState.statusId,
        viewMode: queryState.viewMode,
        statusOptions: data?.statuses || [],
        rows: data?.items || [],
        meta,
        state: status,
        errorMessage: errorMsg,
        headerExtraHtml: qaExtra,
        columns: [
          { label: 'Mã hồ sơ', render: (r) => `<span class="font-mono text-xs font-semibold text-primary" translate="no">${escapeHtml(r.requestId)}</span>` },
          { label: 'Doanh nghiệp', render: (r) => `<p class="font-medium text-ink max-w-[230px] truncate">${escapeHtml(r.customerName)}</p>` },
          { label: 'Số tiền đề nghị', align: 'right', render: (r) => `<span class="font-mono text-xs font-semibold tabular-nums">${escapeHtml(formatCurrency(r.requestedAmount, r.currency))}</span>` },
          { label: 'Ý kiến trình duyệt', render: (r) => `<p class="text-xs text-ink-secondary max-w-[260px] truncate">${escapeHtml(r.approvalOpinion || '—')}</p>` },
          { label: 'Trạng thái', render: (r) => renderStatusBadge(r.statusId, r.statusName) },
          {
            label: 'Thao tác',
            align: 'right',
            cardRole: 'action',
            render: (r) => `<button type="button" data-quick-view="${escapeHtml(r.requestId)}" class="ds-btn ds-btn-ghost ds-btn-sm">Xem tóm tắt</button>`,
          },
        ],
      });

      return {
        title: 'Tổng quan Điều hành & Phê duyệt',
        subtitle: 'Giám sát danh sách hồ sơ trình duyệt, tỷ lệ phê duyệt và khối lượng cam kết L/C.',
        body: `${kpisHtml}${tableHtml}`,
      };
    }

    // ADMIN
    const k = data?.kpis || {};
    const kpisHtml = renderDashboardKpis([
      { label: 'Bộ phận nghiệp vụ', value: formatNumber(k.departmentCount ?? 0), hint: 'Bảng BOPHAN', icon: 'building' },
      { label: 'Vai trò hệ thống', value: formatNumber(k.roleCount ?? 0), hint: 'Bảng VAITRO (không gộp vai trò)', icon: 'lock', iconBg: 'bg-status-info-bg text-status-info' },
      { label: 'Nhân viên & Khách hàng DN', value: `${formatNumber(k.staffCount ?? 0)} / ${formatNumber(k.corporateCustomerCount ?? 0)}`, hint: 'NHANVIEN / KHACHHANGDN', icon: 'users', iconBg: 'bg-status-success-bg text-status-success' },
      { label: 'Danh mục Loại L/C & Trạng thái', value: `${formatNumber(k.lcTypeCount ?? 0)} / ${formatNumber(k.statusCount ?? 0)}`, hint: 'LOAILC / TRANGTHAI', icon: 'layers' },
    ]);

    const tableHtml = renderDataTableCard({
      idPrefix: 'dash-table',
      title: 'Nhật ký xử lý hồ sơ gần đây (LICHSUXULY)',
      subtitle: 'Theo dõi vết chuyển trạng thái hồ sơ trên toàn hệ thống',
      searchValue: queryState.search,
      viewMode: queryState.viewMode,
      searchPlaceholder: 'Tìm theo mã lịch sử, mã hồ sơ, người thao tác…',
      showStatusFilter: false,
      rows: data?.items || [],
      meta,
      state: status,
      errorMessage: errorMsg,
      headerExtraHtml: qaExtra,
      columns: [
        { label: 'Mã log', render: (r) => `<span class="font-mono text-xs text-ink-muted" translate="no">${escapeHtml(r.historyId)}</span>` },
        { label: 'Hồ sơ L/C', render: (r) => `<span class="font-mono text-xs font-semibold text-primary" translate="no">${escapeHtml(r.requestId)}</span>` },
        { label: 'Tác nhân thực hiện', render: (r) => `<span class="text-xs font-medium text-ink">${escapeHtml(r.actorDisplay)}</span>` },
        { label: 'Chuyển trạng thái', render: (r) => `${renderBadge(r.action, 'info')}` },
        { label: 'Nội dung', render: (r) => `<p class="text-xs text-ink-secondary max-w-[300px] truncate">${escapeHtml(r.content)}</p>` },
        { label: 'Thời gian', align: 'right', render: (r) => `<span class="text-xs text-ink-muted tabular-nums">${escapeHtml(formatDateTime(r.timestamp))}</span>` },
      ],
    });

    return {
      title: 'Tổng quan Quản trị Hệ thống',
      subtitle: 'Quản lý cơ cấu bộ phận, vai trò, danh mục chuẩn và giám sát nhật ký xử lý.',
      body: `${kpisHtml}${tableHtml}`,
    };
  };

  const renderCycle = async (preserveSearchFocus = false) => {
    const activeSearch = document.getElementById('dash-table-search');
    const wasSearchFocused = preserveSearchFocus || document.activeElement === activeSearch;
    const caretPos = activeSearch ? activeSearch.selectionStart : null;

    const loadingConfig = buildViewConfig('loading', latestPayload?.data, latestPayload?.meta, '');
    renderShell({
      breadcrumbs: [{ label: actorMeta.shortLabel }, { label: loadingConfig.title }],
      pageTitle: loadingConfig.title,
      pageSubtitle: loadingConfig.subtitle,
      contentHtml: loadingConfig.body,
    });

    try {
      const response = await fetchForActor();
      latestPayload = response;
      const readyConfig = buildViewConfig('ready', response.data, response.meta, '');
      renderShell({
        breadcrumbs: [{ label: actorMeta.shortLabel }, { label: readyConfig.title }],
        pageTitle: readyConfig.title,
        pageSubtitle: readyConfig.subtitle,
        contentHtml: readyConfig.body,
      });
      bindInteractiveHandlers(response.data?.items || []);
      if (wasSearchFocused) {
        const nextSearch = document.getElementById('dash-table-search');
        if (nextSearch) {
          nextSearch.focus();
          const pos = caretPos ?? nextSearch.value.length;
          nextSearch.setSelectionRange(pos, pos);
        }
      }
    } catch (err) {
      const errorConfig = buildViewConfig('error', latestPayload?.data, latestPayload?.meta, err.message);
      renderShell({
        breadcrumbs: [{ label: actorMeta.shortLabel }, { label: errorConfig.title }],
        pageTitle: errorConfig.title,
        pageSubtitle: errorConfig.subtitle,
        contentHtml: errorConfig.body,
      });
      showToast({
        type: 'error',
        title: 'Lỗi tải dữ liệu',
        message: err.message || 'Không thể tải dữ liệu Dashboard.',
      });
      bindInteractiveHandlers([]);
    }
  };

  const bindInteractiveHandlers = (currentItems) => {
    bindDataTableEvents({
      idPrefix: 'dash-table',
      onSearch: (val) => {
        queryState.search = val;
        queryState.page = 1;
        renderCycle(true);
      },
      onStatusChange: (val) => {
        queryState.statusId = val;
        queryState.page = 1;
        renderCycle();
      },
      onPrevPage: () => {
        if (queryState.page > 1) {
          queryState.page -= 1;
          renderCycle();
        }
      },
      onNextPage: () => {
        queryState.page += 1;
        renderCycle();
      },
      onViewModeChange: (mode) => {
        queryState.viewMode = mode;
        renderCycle();
      },
      onRetry: () => {
        queryState.qaMode = 'NORMAL';
        renderCycle();
      },
      onResetFilter: () => {
        queryState.search = '';
        queryState.statusId = 'ALL';
        queryState.qaMode = 'NORMAL';
        queryState.page = 1;
        renderCycle();
      },
    });

    document.getElementById('qa-state-select')?.addEventListener('change', (e) => {
      queryState.qaMode = e.target.value;
      queryState.page = 1;
      renderCycle();
    });

    document.querySelectorAll('[data-quick-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-quick-view');
        const found = currentItems.find((item) => item.requestId === id);
        if (found) openQuickSummaryModal(found);
      });
    });
  };

  await renderCycle();
}
