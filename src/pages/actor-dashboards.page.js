import { renderBadge, renderDomainBadge, renderStatusBadge } from '../components/badge.js';
import { bindDataTableEvents, renderDataTableCard } from '../components/data-table.js';
import { openConfirmModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { ACTOR_CODES, ACTORS } from '../constants/actors.js';
import { getActionLabel } from '../constants/statuses.js';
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

function getDetailPathForActor(actorCode, requestId) {
  const id = encodeURIComponent(requestId);
  if (actorCode === ACTOR_CODES.CUSTOMER) return `#/customer/lc/${id}`;
  if (actorCode === ACTOR_CODES.TRADE_OPS) return `#/trade-ops/lc/${id}`;
  if (actorCode === ACTOR_CODES.CREDIT) return `#/credit/lc/${id}`;
  if (actorCode === ACTOR_CODES.MANAGER) return `#/manager/lc/${id}`;
  return `#/admin/lc/${id}`;
}

function renderKpiGrid(cards, animate = false) {
  return `
    <section aria-label="Thống kê tổng quan" class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 ${animate ? 'kpi-stagger' : ''}">
      ${cards
        .map(
          (card) => `
        <article class="ds-card ds-kpi-card p-5 flex flex-col justify-between gap-3">
          <div class="flex items-start justify-between gap-3">
            <p class="text-xs font-semibold text-ink-secondary">${escapeHtml(card.label)}</p>
            <span class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg || 'bg-primary-soft text-primary'}">
              ${iconSvg(card.icon || 'chart', 'w-4 h-4')}
            </span>
          </div>
          <div>
            <p class="text-2xl font-bold text-ink tabular-nums tracking-tight">${escapeHtml(card.value)}</p>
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
      <label for="qa-state-select" class="sr-only">Chế độ hiển thị dữ liệu</label>
      <select id="qa-state-select" class="ds-select h-9 text-xs w-44">
        <option value="NORMAL" ${currentSimMode === 'NORMAL' ? 'selected' : ''}>Dữ liệu bình thường</option>
        <option value="EMPTY" ${currentSimMode === 'EMPTY' ? 'selected' : ''}>Trạng thái danh sách rỗng</option>
        <option value="NETWORK_ERROR" ${currentSimMode === 'NETWORK_ERROR' ? 'selected' : ''}>Kiểm thử lỗi mạng</option>
        <option value="FORBIDDEN_403" ${currentSimMode === 'FORBIDDEN_403' ? 'selected' : ''}>Kiểm thử lỗi quyền (403)</option>
      </select>
    </div>
  `;
}

function openQuickSummaryModal(row, actorCode) {
  openConfirmModal({
    title: `Tóm tắt hồ sơ ${row.requestId}`,
    description: 'Thông tin tổng hợp của hồ sơ đề nghị mở Thư tín dụng.',
    details: [
      { label: 'Doanh nghiệp', value: row.customerName },
      { label: 'Bên thụ hưởng', value: `${row.beneficiaryName} (${row.beneficiaryCountry})` },
      { label: 'Hợp đồng ngoại thương', value: row.contractNumber },
      { label: 'Loại L/C', value: row.lcTypeName },
      { label: 'Giá trị đề nghị', value: formatCurrency(row.requestedAmount, row.currency) },
      { label: 'Tỷ lệ ký quỹ đề nghị', value: formatPercent(row.requestedDepositRate) },
      { label: 'Trạng thái hiện tại', value: row.statusName },
    ],
    confirmLabel: 'Xem chi tiết hồ sơ',
    cancelLabel: 'Đóng',
    onConfirm: async () => {
      window.location.hash = getDetailPathForActor(actorCode, row.requestId);
    },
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
      const limitTotal = Number(k.creditLimitTotal || 0);
      const limitRemaining = Number(k.creditLimitRemaining || 0);
      const limitUsed = Math.max(0, limitTotal - limitRemaining);
      const limitPercent = limitTotal > 0 ? Math.min(100, Math.round((limitUsed / limitTotal) * 100)) : 0;

      const kpisHtml = renderDashboardKpis([
        { label: 'Tổng hồ sơ mở L/C', value: formatNumber(k.totalRequests ?? 0), hint: 'Thuộc doanh nghiệp hiện tại', icon: 'folder' },
        { label: 'Đang xử lý tại ngân hàng', value: formatNumber(k.inProgressCount ?? 0), hint: 'Từ tiếp nhận đến chờ phát hành', icon: 'inbox', iconBg: 'bg-status-info-bg text-status-info' },
        { label: 'Cần bổ sung chứng từ', value: formatNumber(k.supplementRequiredCount ?? 0), hint: 'Cần phản hồi đúng hạn', icon: 'alert', iconBg: 'bg-status-warning-bg text-status-warning' },
        {
          label: `Hạn mức còn lại (${k.creditLimitCurrency || 'USD'})`,
          value: formatCurrency(limitRemaining, k.creditLimitCurrency || 'USD'),
          hint: `Tổng hạn mức: ${formatCurrency(limitTotal, k.creditLimitCurrency || 'USD')}`,
          icon: 'shield-check',
          iconBg: 'bg-status-success-bg text-status-success',
        },
      ]);

      const customerInsightHtml = `
        <section class="grid grid-cols-1 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-4">
          <article class="ds-card p-5 flex flex-col justify-between gap-4">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 class="text-sm font-bold text-ink">Tình hình sử dụng hạn mức tín dụng</h2>
                <p class="mt-0.5 text-xs text-ink-secondary">Người đại diện: ${escapeHtml(data?.customer?.representativeName || session.user.displayName)}</p>
              </div>
              <span class="ds-badge ds-badge-primary">${limitPercent}% đã sử dụng</span>
            </div>
            <div>
              <div class="h-2.5 w-full rounded-full bg-surface-subtle overflow-hidden">
                <div class="progress-fill h-full rounded-full bg-primary" style="width:${Math.max(4, limitPercent)}%"></div>
              </div>
              <div class="mt-3 grid grid-cols-2 gap-3 text-xs">
                <div class="rounded-lg bg-surface-subtle px-3 py-2">
                  <span class="text-ink-muted">Đã cam kết sử dụng</span>
                  <p class="mt-0.5 font-mono font-semibold text-ink tabular-nums">${escapeHtml(formatCurrency(limitUsed, k.creditLimitCurrency || 'USD'))}</p>
                </div>
                <div class="rounded-lg bg-primary-soft px-3 py-2 border border-primary-border">
                  <span class="text-primary">Hạn mức khả dụng</span>
                  <p class="mt-0.5 font-mono font-semibold text-primary tabular-nums">${escapeHtml(formatCurrency(limitRemaining, k.creditLimitCurrency || 'USD'))}</p>
                </div>
              </div>
            </div>
          </article>
          <article class="ds-card p-5 flex flex-col justify-between gap-3">
            <div>
              <h2 class="text-sm font-bold text-ink">Thao tác nhanh doanh nghiệp</h2>
              <p class="mt-0.5 text-xs text-ink-secondary">Truy cập nhanh các nghiệp vụ L/C thường dùng</p>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-1 gap-2">
              <a href="#/customer/lc/create" class="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-subtle/60 px-3.5 py-2.5 hover:border-primary hover:bg-primary-soft transition-colors">
                <span class="flex items-center gap-2.5 text-xs font-semibold text-ink">${iconSvg('plus-circle', 'w-4 h-4 text-primary')}Lập đề nghị mở L/C mới</span>
                ${iconSvg('chevronRight', 'w-4 h-4 text-ink-muted')}
              </a>
              <a href="#/customer/documents" class="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-subtle/60 px-3.5 py-2.5 hover:border-primary hover:bg-primary-soft transition-colors">
                <span class="flex items-center gap-2.5 text-xs font-semibold text-ink">${iconSvg('document', 'w-4 h-4 text-primary')}Tải chứng từ &amp; phản hồi bổ sung</span>
                ${iconSvg('chevronRight', 'w-4 h-4 text-ink-muted')}
              </a>
              <a href="#/customer/search" class="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-subtle/60 px-3.5 py-2.5 hover:border-primary hover:bg-primary-soft transition-colors">
                <span class="flex items-center gap-2.5 text-xs font-semibold text-ink">${iconSvg('search', 'w-4 h-4 text-primary')}Tra cứu tiến độ &amp; lịch sử</span>
                ${iconSvg('chevronRight', 'w-4 h-4 text-ink-muted')}
              </a>
            </div>
          </article>
        </section>
      `;

      const supplementBanner =
        data?.pendingSupplements?.length > 0
          ? `
          <div class="rounded-xl border border-status-warning-border bg-status-warning-bg px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div class="flex items-start gap-3">
              <span class="text-status-warning mt-0.5">${iconSvg('alert', 'w-5 h-5')}</span>
              <div>
                <p class="text-sm font-semibold text-ink">Có ${data.pendingSupplements.length} yêu cầu bổ sung chứng từ cần xử lý</p>
                <p class="text-xs text-ink-secondary mt-0.5">${escapeHtml(data.pendingSupplements[0].noiDungYeuCau)}</p>
              </div>
            </div>
            <a href="#/customer/documents" class="ds-btn ds-btn-secondary ds-btn-sm shrink-0">Xử lý bổ sung</a>
          </div>`
          : '';

      const tableHtml = renderDataTableCard({
        idPrefix: 'dash-table',
        title: 'Hồ sơ L/C gần đây của doanh nghiệp',
        subtitle: 'Theo dõi tiến độ xử lý các yêu cầu mở thư tín dụng',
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
            render: (r) => `<a href="${getDetailPathForActor(actorCode, r.requestId)}" class="font-mono text-xs font-semibold text-primary hover:underline" translate="no">${escapeHtml(r.requestId)}</a>`,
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
        actionsHtml: `<a href="#/customer/lc/create" class="ds-btn ds-btn-primary ds-btn-sm">${iconSvg('plus-circle', 'w-4 h-4')}<span>Tạo yêu cầu mở L/C</span></a>`,
        body: `${kpisHtml}${customerInsightHtml}${supplementBanner}${tableHtml}`,
      };
    }

    if (actorCode === ACTOR_CODES.TRADE_OPS) {
      const k = data?.kpis || {};
      const kpisHtml = renderDashboardKpis([
        { label: 'Chờ tiếp nhận', value: formatNumber(k.waitingIntakeCount ?? 0), hint: 'Hồ sơ khách hàng vừa nộp', icon: 'inbox', iconBg: 'bg-status-info-bg text-status-info' },
        { label: 'Đang kiểm tra chứng từ', value: formatNumber(k.checkingDocsCount ?? 0), hint: 'Đối chiếu bộ chứng từ gốc', icon: 'document' },
        { label: 'Đang chờ bổ sung', value: formatNumber(k.supplementWaitingCount ?? 0), hint: 'Đã gửi yêu cầu tới doanh nghiệp', icon: 'alert', iconBg: 'bg-status-warning-bg text-status-warning' },
        { label: 'Sẵn sàng phát hành', value: formatNumber(k.readyToIssueCount ?? 0), hint: `Đã phát hành: ${k.issuedCount ?? 0} L/C`, icon: 'shield-check', iconBg: 'bg-status-success-bg text-status-success' },
      ]);

      const tradeOpsStripHtml = `
        <section class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <a href="#/trade-ops/intake" class="ds-card ds-kpi-card p-4 flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <span class="w-10 h-10 rounded-xl bg-status-info-bg text-status-info flex items-center justify-center shrink-0">${iconSvg('inbox', 'w-5 h-5')}</span>
              <div class="min-w-0">
                <p class="text-sm font-bold text-ink">Tiếp nhận hồ sơ</p>
                <p class="text-xs text-ink-secondary truncate">${formatNumber(k.waitingIntakeCount ?? 0)} hồ sơ chờ tiếp nhận xử lý</p>
              </div>
            </div>
            ${iconSvg('chevronRight', 'w-4 h-4 text-ink-muted shrink-0')}
          </a>
          <a href="#/trade-ops/supplements" class="ds-card ds-kpi-card p-4 flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <span class="w-10 h-10 rounded-xl bg-status-warning-bg text-status-warning flex items-center justify-center shrink-0">${iconSvg('alert', 'w-5 h-5')}</span>
              <div class="min-w-0">
                <p class="text-sm font-bold text-ink">Theo dõi bổ sung</p>
                <p class="text-xs text-ink-secondary truncate">${formatNumber(k.supplementWaitingCount ?? 0)} hồ sơ đang chờ phản hồi</p>
              </div>
            </div>
            ${iconSvg('chevronRight', 'w-4 h-4 text-ink-muted shrink-0')}
          </a>
          <a href="#/trade-ops/issuance" class="ds-card ds-kpi-card p-4 flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <span class="w-10 h-10 rounded-xl bg-status-success-bg text-status-success flex items-center justify-center shrink-0">${iconSvg('shield-check', 'w-5 h-5')}</span>
              <div class="min-w-0">
                <p class="text-sm font-bold text-ink">Ký quỹ &amp; Phát hành</p>
                <p class="text-xs text-ink-secondary truncate">${formatNumber(k.readyToIssueCount ?? 0)} hồ sơ sẵn sàng thu phí &amp; cấp L/C</p>
              </div>
            </div>
            ${iconSvg('chevronRight', 'w-4 h-4 text-ink-muted shrink-0')}
          </a>
        </section>
      `;

      const tableHtml = renderDataTableCard({
        idPrefix: 'dash-table',
        title: 'Hàng đợi xử lý hồ sơ Trade Ops',
        subtitle: 'Các hồ sơ đã nộp chính thức đang trong quy trình xử lý',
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
          { label: 'Mã hồ sơ', render: (r) => `<a href="${getDetailPathForActor(actorCode, r.requestId)}" class="font-mono text-xs font-semibold text-primary hover:underline" translate="no">${escapeHtml(r.requestId)}</a>` },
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
        actionsHtml: `<a href="#/trade-ops/intake" class="ds-btn ds-btn-primary ds-btn-sm">${iconSvg('inbox', 'w-4 h-4')}<span>Hàng đợi tiếp nhận</span></a>`,
        body: `${kpisHtml}${tradeOpsStripHtml}${tableHtml}`,
      };
    }

    if (actorCode === ACTOR_CODES.CREDIT) {
      const k = data?.kpis || {};
      const kpisHtml = renderDashboardKpis([
        { label: 'Cần thẩm định tín dụng', value: formatNumber(k.pendingAppraisalCount ?? 0), hint: 'Hồ sơ chờ thẩm định hạn mức', icon: 'scale', iconBg: 'bg-status-warning-bg text-status-warning' },
        { label: 'Đã trình Cấp quản lý', value: formatNumber(k.submittedForApprovalCount ?? 0), hint: 'Chờ kết quả phê duyệt', icon: 'document', iconBg: 'bg-status-info-bg text-status-info' },
        { label: 'Đã được phê duyệt', value: formatNumber(k.approvedCount ?? 0), hint: 'Đủ điều kiện chuyển ký quỹ', icon: 'check-circle', iconBg: 'bg-status-success-bg text-status-success' },
        { label: 'Hạn mức đang hiệu lực', value: formatNumber(k.activeLimitsCount ?? 0), hint: `Sắp hết hạn: ${k.expiringLimitsCount ?? 0} hạn mức`, icon: 'building' },
      ]);

      const creditLimits = data?.creditLimits || [];
      const limitsSectionHtml = creditLimits.length
        ? `
        <section class="ds-card overflow-hidden">
          <div class="ds-card-header-band flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 class="text-base font-bold text-ink">Hạn mức tín dụng doanh nghiệp</h2>
              <p class="text-xs text-ink-secondary mt-0.5">Theo dõi hiệu lực và điều kiện ký quỹ theo từng doanh nghiệp</p>
            </div>
            <a href="#/credit/limits" class="ds-btn ds-btn-secondary ds-btn-sm">Quản lý hạn mức</a>
          </div>
          <div class="p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
            ${creditLimits.map((limit) => `
              <article class="rounded-xl border border-line bg-surface-subtle/50 p-4 flex flex-col justify-between gap-3">
                <div class="flex items-start justify-between gap-2">
                  <span class="font-mono text-xs font-bold text-primary" translate="no">${escapeHtml(limit.creditLimitId)}</span>
                  ${renderDomainBadge(limit.status)}
                </div>
                <div>
                  <p class="text-sm font-bold text-ink line-clamp-2">${escapeHtml(limit.customerName)}</p>
                  <p class="mt-2 text-lg font-bold font-mono text-ink tabular-nums">${escapeHtml(formatCurrency(limit.amount, limit.currency))}</p>
                </div>
                <div class="pt-2.5 border-t border-line text-xs text-ink-secondary space-y-1">
                  <p>Hiệu lực: <span class="font-medium text-ink tabular-nums">${escapeHtml(formatDate(limit.validFrom))} – ${escapeHtml(formatDate(limit.validTo))}</span></p>
                  <p class="line-clamp-2 text-ink-muted">${escapeHtml(limit.depositCondition || '—')}</p>
                </div>
              </article>
            `).join('')}
          </div>
        </section>`
        : '';

      const tableHtml = renderDataTableCard({
        idPrefix: 'dash-table',
        title: 'Danh sách hồ sơ thuộc luồng Thẩm định Tín dụng',
        subtitle: 'Theo dõi hạn mức tín dụng và tỷ lệ ký quỹ của doanh nghiệp',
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
          { label: 'Mã hồ sơ', render: (r) => `<a href="${getDetailPathForActor(actorCode, r.requestId)}" class="font-mono text-xs font-semibold text-primary hover:underline" translate="no">${escapeHtml(r.requestId)}</a>` },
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
        actionsHtml: `<a href="#/credit/appraisal" class="ds-btn ds-btn-primary ds-btn-sm">${iconSvg('scale', 'w-4 h-4')}<span>Thẩm định hồ sơ</span></a>`,
        body: `${kpisHtml}${limitsSectionHtml}${tableHtml}`,
      };
    }

    if (actorCode === ACTOR_CODES.MANAGER) {
      const k = data?.kpis || {};
      const kpisHtml = renderDashboardKpis([
        { label: 'Hồ sơ chờ phê duyệt', value: formatNumber(k.pendingApprovalCount ?? 0), hint: `Tổng giá trị USD chờ duyệt: ${formatCurrency(k.pendingVolumeUsd ?? 0, 'USD')}`, icon: 'check-circle', iconBg: 'bg-accent-soft text-accent' },
        { label: 'Đã duyệt – Chờ phát hành', value: formatNumber(k.approvedAwaitingIssueCount ?? 0), hint: 'Đang thu ký quỹ & phí mở L/C', icon: 'shield-check', iconBg: 'bg-status-success-bg text-status-success' },
        { label: 'Tổng L/C đã phát hành', value: formatNumber(k.issuedTotalCount ?? 0), hint: 'Đã phát hành điện MT700', icon: 'chart' },
        { label: 'Hồ sơ đã từ chối', value: formatNumber(k.rejectedCount ?? 0), hint: 'Không đạt điều kiện phê duyệt', icon: 'xCircle', iconBg: 'bg-status-error-bg text-status-error' },
      ]);

      const pendingItems = (data?.items || []).filter((item) => item.statusId === 'TT06');
      const totalDecisionPool = Math.max(1, (k.pendingApprovalCount || 0) + (k.approvedAwaitingIssueCount || 0) + (k.issuedTotalCount || 0) + (k.rejectedCount || 0));
      const managerFocusHtml = `
        <section class="grid grid-cols-1 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-4">
          <article class="ds-card p-5 space-y-4">
            <div class="flex items-center justify-between gap-3">
              <div>
                <h2 class="text-sm font-bold text-ink">Hồ sơ ưu tiên cần phê duyệt</h2>
                <p class="text-xs text-ink-secondary mt-0.5">Xem xét ý kiến thẩm định và ra quyết định nhanh</p>
              </div>
              <a href="#/manager/approvals" class="ds-btn ds-btn-secondary ds-btn-sm">Xem tất cả</a>
            </div>
            ${pendingItems.length
              ? pendingItems.slice(0, 2).map((item) => `
                <div class="rounded-xl border border-accent-border bg-accent-soft/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div class="min-w-0">
                    <div class="flex items-center gap-2">
                      <span class="font-mono text-xs font-bold text-primary">${escapeHtml(item.requestId)}</span>
                      <span class="font-mono text-xs font-semibold text-ink tabular-nums">${escapeHtml(formatCurrency(item.requestedAmount, item.currency))}</span>
                    </div>
                    <p class="mt-1 text-sm font-semibold text-ink truncate">${escapeHtml(item.customerName)}</p>
                    <p class="mt-1 text-xs text-ink-secondary line-clamp-2">${escapeHtml(item.approvalOpinion || '')}</p>
                  </div>
                  <a href="#/manager/approvals/${encodeURIComponent(item.requestId)}" class="ds-btn ds-btn-accent ds-btn-sm shrink-0">Xem xét duyệt</a>
                </div>
              `).join('')
              : '<p class="text-xs text-ink-muted py-3">Hiện không có hồ sơ nào đang chờ phê duyệt.</p>'}
          </article>
          <article class="ds-card p-5 flex flex-col justify-between gap-4">
            <div>
              <h2 class="text-sm font-bold text-ink">Cơ cấu kết quả xử lý hồ sơ</h2>
              <p class="text-xs text-ink-secondary mt-0.5">Phân bổ tỷ trọng hồ sơ trong luồng phê duyệt</p>
            </div>
            <div class="space-y-3 text-xs">
              ${[
                ['Chờ phê duyệt', k.pendingApprovalCount || 0, 'bg-accent'],
                ['Đã duyệt – Chờ phát hành', k.approvedAwaitingIssueCount || 0, 'bg-status-info'],
                ['Đã phát hành L/C', k.issuedTotalCount || 0, 'bg-status-success'],
                ['Đã từ chối', k.rejectedCount || 0, 'bg-status-error'],
              ].map(([label, count, color]) => `
                <div>
                  <div class="flex justify-between gap-2">
                    <span class="text-ink-secondary font-medium">${label}</span>
                    <span class="font-mono font-semibold text-ink tabular-nums">${count}</span>
                  </div>
                  <div class="mt-1.5 h-2 rounded-full bg-surface-subtle overflow-hidden">
                    <div class="progress-fill h-full rounded-full ${color}" style="width:${count ? Math.max(6, Math.round((count / totalDecisionPool) * 100)) : 0}%"></div>
                  </div>
                </div>
              `).join('')}
            </div>
          </article>
        </section>
      `;

      const tableHtml = renderDataTableCard({
        idPrefix: 'dash-table',
        title: 'Hồ sơ trình Cấp quản lý xem xét & phê duyệt',
        subtitle: 'Tổng hợp hồ sơ trình duyệt và tình hình phê duyệt',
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
          { label: 'Mã hồ sơ', render: (r) => `<a href="${getDetailPathForActor(actorCode, r.requestId)}" class="font-mono text-xs font-semibold text-primary hover:underline" translate="no">${escapeHtml(r.requestId)}</a>` },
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
        actionsHtml: `<a href="#/manager/approvals" class="ds-btn ds-btn-primary ds-btn-sm">${iconSvg('check-circle', 'w-4 h-4')}<span>Danh sách chờ duyệt</span></a>`,
        body: `${kpisHtml}${managerFocusHtml}${tableHtml}`,
      };
    }

    // ADMIN
    const k = data?.kpis || {};
    const kpisHtml = renderDashboardKpis([
      { label: 'Bộ phận nghiệp vụ', value: formatNumber(k.departmentCount ?? 0), hint: 'Cơ cấu phòng ban trực thuộc', icon: 'building' },
      { label: 'Vai trò hệ thống', value: formatNumber(k.roleCount ?? 0), hint: 'Phân quyền theo nghiệp vụ', icon: 'lock', iconBg: 'bg-status-info-bg text-status-info' },
      { label: 'Nhân viên & Khách hàng DN', value: `${formatNumber(k.staffCount ?? 0)} / ${formatNumber(k.corporateCustomerCount ?? 0)}`, hint: 'Nhân sự & Doanh nghiệp giao dịch', icon: 'users', iconBg: 'bg-status-success-bg text-status-success' },
      { label: 'Danh mục Loại L/C & Trạng thái', value: `${formatNumber(k.lcTypeCount ?? 0)} / ${formatNumber(k.statusCount ?? 0)}`, hint: 'Cấu hình danh mục chuẩn', icon: 'layers' },
    ]);

    const adminOverviewHtml = (data?.departments?.length || data?.roles?.length)
      ? `
      <section class="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <article class="ds-card overflow-hidden">
          <div class="ds-card-header-band flex items-center justify-between gap-3">
            <div>
              <h2 class="text-sm font-bold text-ink">Cơ cấu bộ phận nghiệp vụ</h2>
              <p class="text-xs text-ink-secondary mt-0.5">Các phòng ban tham gia vận hành L/C</p>
            </div>
            <a href="#/admin/organization" class="ds-btn ds-btn-secondary ds-btn-sm">Chi tiết</a>
          </div>
          <div class="p-4 divide-y divide-line">
            ${(data.departments || []).map((dept) => `
              <div class="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <p class="text-xs font-semibold text-ink truncate">${escapeHtml(dept.tenBoPhan)}</p>
                  <p class="text-[11px] text-ink-muted truncate">${escapeHtml(dept.moTa || '')}</p>
                </div>
                ${renderDomainBadge(dept.trangThai)}
              </div>
            `).join('')}
          </div>
        </article>
        <article class="ds-card overflow-hidden">
          <div class="ds-card-header-band flex items-center justify-between gap-3">
            <div>
              <h2 class="text-sm font-bold text-ink">Vai trò &amp; Nhóm quyền hệ thống</h2>
              <p class="text-xs text-ink-secondary mt-0.5">Truy cập nhanh các phân hệ quản trị</p>
            </div>
            <a href="#/admin/master-data" class="ds-btn ds-btn-secondary ds-btn-sm">Danh mục</a>
          </div>
          <div class="p-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            ${(data.roles || []).map((role) => `
              <div class="rounded-xl border border-line bg-surface-subtle/60 p-3">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-mono text-[11px] font-semibold text-primary">${escapeHtml(role.maVaiTro)}</span>
                  ${renderDomainBadge(role.trangThai)}
                </div>
                <p class="mt-1.5 text-xs font-bold text-ink">${escapeHtml(role.tenVaiTro)}</p>
                <p class="mt-0.5 text-[11px] text-ink-secondary line-clamp-2">${escapeHtml(role.moTa || '')}</p>
              </div>
            `).join('')}
          </div>
        </article>
      </section>`
      : '';

    const tableHtml = renderDataTableCard({
      idPrefix: 'dash-table',
      title: 'Nhật ký xử lý hồ sơ gần đây',
      subtitle: 'Theo dõi lịch sử thao tác và chuyển trạng thái hồ sơ trên toàn hệ thống',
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
        { label: 'Hồ sơ L/C', render: (r) => `<a href="${getDetailPathForActor(actorCode, r.requestId)}" class="font-mono text-xs font-semibold text-primary hover:underline" translate="no">${escapeHtml(r.requestId)}</a>` },
        { label: 'Tác nhân thực hiện', render: (r) => `<span class="text-xs font-medium text-ink">${escapeHtml(r.actorDisplay)}</span>` },
        { label: 'Hành động', render: (r) => `${renderBadge(getActionLabel(r.action), 'info')}` },
        { label: 'Nội dung', render: (r) => `<p class="text-xs text-ink-secondary max-w-[300px] truncate">${escapeHtml(r.content)}</p>` },
        { label: 'Thời gian', align: 'right', render: (r) => `<span class="text-xs text-ink-muted tabular-nums">${escapeHtml(formatDateTime(r.timestamp))}</span>` },
      ],
    });

    return {
      title: 'Tổng quan Quản trị Hệ thống',
      subtitle: 'Quản lý cơ cấu bộ phận, vai trò, danh mục chuẩn và giám sát nhật ký xử lý.',
      actionsHtml: `<a href="#/admin/employees" class="ds-btn ds-btn-primary ds-btn-sm">${iconSvg('users', 'w-4 h-4')}<span>Quản lý nhân viên</span></a>`,
      body: `${kpisHtml}${adminOverviewHtml}${tableHtml}`,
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
      pageActionsHtml: loadingConfig.actionsHtml || '',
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
        pageActionsHtml: readyConfig.actionsHtml || '',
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
        if (found) openQuickSummaryModal(found, actorCode);
      });
    });
  };

  await renderCycle();
}
