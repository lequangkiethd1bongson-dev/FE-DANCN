import { bindDataTableEvents, renderDataTableCard } from '../components/data-table.js';
import { openConfirmModal } from '../components/modal.js';
import { renderPageTable, renderFormFields, renderInlineNotice, renderTimeline, formValues, showFieldErrors, escapeColumn } from '../components/page-helpers.js';
import { renderStatusBadge } from '../components/badge.js';
import { showToast } from '../components/toast.js';
import { ACTOR_CODES } from '../constants/actors.js';
import { MOCK_NHAN_VIEN, MOCK_TRANG_THAI } from '../mocks/db.mock.js';
import { getCustomerDocuments, uploadDocument, respondToSupplement, validateDocumentFile, downloadDocument } from '../services/document.service.js';
import {
  createLcRequest,
  getCreateOptions,
  getLcRequestById,
  getLcRequests,
  submitLcRequest,
  updateLcRequest,
} from '../services/lc-request.service.js';
import { getApplicationDetail, getApplicationHistory, listApplications } from '../services/workflow.service.js';
import { escapeHtml, formatCurrency, formatDate, formatDateTime, formatFileSize } from '../utils/format.js';
import { iconSvg } from '../utils/icons.js';

const requestFields = (options = {}, initial = {}) => [
  { name: 'beneficiaryId', label: 'Bên thụ hưởng', type: 'select', required: true, options: options.beneficiaries?.map((row) => ({ value: row.beneficiaryId, label: `${row.name} — ${row.country}` })) || [] },
  { name: 'lcTypeId', label: 'Loại thư tín dụng', type: 'select', required: true, options: options.lcTypes?.map((row) => ({ value: row.lcTypeId, label: row.name })) || [] },
  { name: 'creditLimitId', label: 'Hạn mức tín dụng', type: 'select', options: [{ value: '', label: 'Chưa gắn hạn mức' }, ...(options.creditLimits || []).map((row) => ({ value: row.creditLimitId, label: `${row.creditLimitId} — ${formatCurrency(row.amount, row.currency)}` }))] },
  { name: 'contractNumber', label: 'Số hợp đồng ngoại thương', required: true, value: initial.contractNumber },
  { name: 'contractSigningDate', label: 'Ngày ký hợp đồng', type: 'date', required: true, value: initial.contractSigningDate },
  { name: 'importPurpose', label: 'Mục đích nhập khẩu', type: 'textarea', required: true, value: initial.importPurpose, className: 'md:col-span-2' },
  { name: 'goodsDescription', label: 'Mô tả hàng hóa', type: 'textarea', required: true, value: initial.goodsDescription, className: 'md:col-span-2' },
  { name: 'requestedAmount', label: 'Số tiền đề nghị', type: 'number', required: true, min: 0.01, step: '0.01', value: initial.requestedAmount },
  { name: 'currency', label: 'Loại tiền', type: 'select', required: true, options: (options.currencies || ['USD', 'EUR', 'VND']).map((item) => ({ value: item, label: item })), value: initial.currency },
  { name: 'requestedDepositRate', label: 'Tỷ lệ ký quỹ đề nghị (%)', type: 'number', required: true, min: 0, max: 100, step: '0.01', value: initial.requestedDepositRate },
  { name: 'note', label: 'Ghi chú', type: 'textarea', value: initial.note, className: 'md:col-span-2' },
];

function applicationActionsHtml(path, statusId, actorCode, requestId) {
  const links = [];
  if (actorCode === ACTOR_CODES.CUSTOMER) {
    links.push(`<a class="ds-btn ds-btn-secondary ds-btn-sm" href="#/customer/lc/${encodeURIComponent(requestId)}/documents">${iconSvg('document', 'w-4 h-4')}Chứng từ</a>`);
    if (['TT01', 'TT04'].includes(statusId)) links.push(`<a class="ds-btn ds-btn-secondary ds-btn-sm" href="#/customer/lc/${encodeURIComponent(requestId)}/edit">Chỉnh sửa</a>`);
  } else if (actorCode === ACTOR_CODES.TRADE_OPS) {
    links.push(`<a class="ds-btn ds-btn-secondary ds-btn-sm" href="#/trade-ops/lc/${encodeURIComponent(requestId)}/check">Kiểm tra hồ sơ</a>`);
  } else if (actorCode === ACTOR_CODES.CREDIT) {
    links.push(`<a class="ds-btn ds-btn-secondary ds-btn-sm" href="#/credit/lc/${encodeURIComponent(requestId)}/assessment">Thẩm định</a>`);
  } else if (actorCode === ACTOR_CODES.MANAGER) {
    links.push(`<a class="ds-btn ds-btn-secondary ds-btn-sm" href="#/manager/approvals/${encodeURIComponent(requestId)}">Xem xét</a>`);
  }
  return links.join('');
}

function renderRequestForm({ requestId = '', options, values = {}, mode = 'create' }) {
  const fields = requestFields(options, values);
  return `
    <section class="ds-card p-5 sm:p-6">
      <div class="mb-5">
        <h2 class="text-base font-bold text-ink">${mode === 'edit' ? 'Cập nhật yêu cầu mở L/C' : 'Thông tin yêu cầu mở L/C'}</h2>
        <p class="mt-1 text-xs text-ink-secondary">Thông tin được ánh xạ sang HOSOLC. Bản nháp được ghi bằng Mock Service; API Backend chưa được kết nối.</p>
      </div>
      <form id="lc-request-form" novalidate>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${renderFormFields(fields, values, {}, { prefix: 'lc-request-form' })}
        </div>
        <div class="mt-6 flex flex-wrap justify-end gap-2">
          <a href="#/customer/lc" class="ds-btn ds-btn-secondary">Hủy</a>
          <button type="submit" class="ds-btn ds-btn-primary" id="lc-request-submit">${mode === 'edit' ? 'Lưu thay đổi' : 'Lưu bản nháp'}</button>
        </div>
      </form>
    </section>
  `;
}

function bindDownloadActions(customerId = null) {
  document.querySelectorAll('[data-download-id]').forEach((button) => {
    button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        const response = await downloadDocument(button.dataset.downloadId, { customerId });
        const url = URL.createObjectURL(response.data.file);
        const link = document.createElement('a');
        link.href = url;
        link.download = response.data.fileName;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch (error) {
        showToast({ type: 'error', title: 'Không thể tải chứng từ', message: error.message });
      } finally {
        button.disabled = false;
      }
    });
  });
}

const applicationListViewState = new Map();

async function mountApplicationList({ session, renderShell, route }) {
  const defaultStatus = route.screen === 'intake-list' ? 'TT02' : route.screen === 'supplement-list' ? 'TT04' : route.screen === 'proposal-list' || route.screen === 'assessment-list' ? 'TT05' : route.screen === 'issuance-list' ? 'TT07' : 'ALL';
  const state = applicationListViewState.get(route.path) || { search: '', statusId: defaultStatus, lcTypeId: 'ALL', page: 1, size: 8, sortBy: 'created-newest', viewMode: 'table' };
  applicationListViewState.set(route.path, state);
  const customerId = session.user.actorCode === ACTOR_CODES.CUSTOMER ? session.user.entityId : null;
  const isCustomer = Boolean(customerId);
  const actor = session.user.actorCode;
  const listRoute = actor === ACTOR_CODES.CUSTOMER ? '/customer/lc' : actor === ACTOR_CODES.TRADE_OPS ? '/trade-ops/applications' : actor === ACTOR_CODES.CREDIT ? '/credit/applications' : actor === ACTOR_CODES.MANAGER ? '/manager/applications' : '/admin/applications';
  const detailPath = (requestId) => actor === ACTOR_CODES.CUSTOMER
    ? `/customer/lc/${encodeURIComponent(requestId)}`
    : actor === ACTOR_CODES.TRADE_OPS
      ? `/trade-ops/lc/${encodeURIComponent(requestId)}`
      : actor === ACTOR_CODES.CREDIT
        ? `/credit/lc/${encodeURIComponent(requestId)}`
        : actor === ACTOR_CODES.MANAGER
          ? `/manager/lc/${encodeURIComponent(requestId)}`
          : `/admin/lc/${encodeURIComponent(requestId)}`;

  const render = async () => {
    renderShell({
      breadcrumbs: [{ label: 'Tổng quan', path: isCustomer ? '/customer/dashboard' : listRoute }, { label: 'Danh sách hồ sơ L/C' }],
      pageTitle: 'Danh sách hồ sơ L/C',
      pageSubtitle: isCustomer ? 'Tra cứu hồ sơ thuộc doanh nghiệp đang đăng nhập.' : 'Tra cứu hồ sơ trong phạm vi công việc được phân quyền.',
      pageActionsHtml: isCustomer ? `<a href="#/customer/lc/create" class="ds-btn ds-btn-primary ds-btn-sm">${iconSvg('plus-circle', 'w-4 h-4')}Tạo yêu cầu</a>` : '',
      contentHtml: '<div class="ds-card p-6"><p role="status" class="text-sm text-ink-secondary">Đang tải hồ sơ…</p></div>',
    });
    try {
      const [response, optionsResponse] = await Promise.all([
        listApplications({
          keyword: state.search,
          statusId: state.statusId,
          lcTypeId: state.lcTypeId,
          assigneeId: state.assigneeId || 'ALL',
          fromDate: state.fromDate || '',
          toDate: state.toDate || '',
          customerId,
          page: 1,
          size: 100,
        }),
        getCreateOptions({ customerId: customerId || 'KHDN001' }),
      ]);
      const sortedRows = response.data.slice().sort((left, right) => {
        if (state.sortBy === 'amount-high') return Number(right.requestedAmount) - Number(left.requestedAmount);
        if (state.sortBy === 'amount-low') return Number(left.requestedAmount) - Number(right.requestedAmount);
        const leftDate = new Date(left.createdAt || 0).getTime();
        const rightDate = new Date(right.createdAt || 0).getTime();
        return state.sortBy === 'created-oldest' ? leftDate - rightDate : rightDate - leftDate;
      });
      const totalPages = Math.ceil(sortedRows.length / state.size);
      state.page = Math.min(state.page, Math.max(totalPages, 1));
      const data = sortedRows.slice((state.page - 1) * state.size, state.page * state.size);
      const columns = [
        escapeColumn('requestId', 'Mã hồ sơ', (row) => `<a href="#${detailPath(row.requestId)}" class="font-mono text-xs font-semibold text-primary" translate="no">${escapeHtml(row.requestId)}</a>`),
        escapeColumn('customerName', 'Doanh nghiệp'),
        escapeColumn('beneficiaryName', 'Bên thụ hưởng'),
        escapeColumn('lcTypeName', 'Loại L/C'),
        escapeColumn('requestedAmount', 'Số tiền', (row) => `<span class="font-mono text-xs tabular-nums">${escapeHtml(formatCurrency(row.requestedAmount, row.currency))}</span>`, 'right'),
        escapeColumn('statusName', 'Trạng thái', (row) => renderStatusBadge(row.statusId, row.statusName), 'left', 'full'),
        escapeColumn('createdAt', 'Ngày tạo / nộp', (row) => `${escapeHtml(formatDate(row.createdAt))}<span class="block text-xs text-ink-muted">Nộp: ${escapeHtml(formatDate(row.submittedAt))}</span>`),
        escapeColumn('assignedOfficerName', 'Nhân viên phụ trách'),
      ];
      renderShell({
        breadcrumbs: [{ label: 'Tổng quan', path: isCustomer ? '/customer/dashboard' : listRoute }, { label: 'Danh sách hồ sơ L/C' }],
        pageTitle: 'Danh sách hồ sơ L/C',
        pageSubtitle: `${response.meta.total || 0} hồ sơ trong phạm vi được phép`,
        pageActionsHtml: isCustomer ? `<a href="#/customer/lc/create" class="ds-btn ds-btn-primary ds-btn-sm">${iconSvg('plus-circle', 'w-4 h-4')}Tạo yêu cầu</a>` : '',
        contentHtml: `
          <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            <label class="ds-field"><span class="ds-label">Loại L/C</span><select id="lc-list-type" class="ds-select"><option value="ALL">Tất cả loại L/C</option>${optionsResponse.data.lcTypes.map((row) => `<option value="${escapeHtml(row.lcTypeId)}" ${state.lcTypeId === row.lcTypeId ? 'selected' : ''}>${escapeHtml(row.name)}</option>`).join('')}</select></label>
            <label class="ds-field"><span class="ds-label">Ngày từ</span><input id="lc-list-from" type="date" class="ds-input" /></label>
            <label class="ds-field"><span class="ds-label">Ngày đến</span><input id="lc-list-to" type="date" class="ds-input" /></label>
            <label class="ds-field"><span class="ds-label">Sắp xếp</span><select id="lc-list-sort" class="ds-select"><option value="created-newest" ${state.sortBy === 'created-newest' ? 'selected' : ''}>Ngày tạo mới nhất</option><option value="created-oldest" ${state.sortBy === 'created-oldest' ? 'selected' : ''}>Ngày tạo cũ nhất</option><option value="amount-high" ${state.sortBy === 'amount-high' ? 'selected' : ''}>Số tiền cao nhất</option><option value="amount-low" ${state.sortBy === 'amount-low' ? 'selected' : ''}>Số tiền thấp nhất</option></select></label>
            ${isCustomer ? '' : `<label class="ds-field"><span class="ds-label">Nhân viên phụ trách</span><select id="lc-list-assignee" class="ds-select"><option value="ALL">Tất cả nhân viên</option>${MOCK_NHAN_VIEN.map((employee) => `<option value="${escapeHtml(employee.maNV)}" ${state.assigneeId === employee.maNV ? 'selected' : ''}>${escapeHtml(employee.hoTen)}</option>`).join('')}</select></label>`}
          </div>
          ${renderDataTableCard({
            idPrefix: 'application-list',
            title: 'Hồ sơ trong quy trình',
            subtitle: 'Mở mã hồ sơ để xem chi tiết và thao tác theo vai trò.',
            searchValue: state.search,
            searchPlaceholder: 'Mã hồ sơ, doanh nghiệp, bên thụ hưởng, hợp đồng…',
            statusFilterValue: state.statusId,
            statusOptions: MOCK_TRANG_THAI,
            columns,
            rows: data,
            meta: {
              page: state.page,
              pageSize: state.size,
              totalItems: response.meta.total,
              totalPages,
            },
            viewMode: state.viewMode,
            emptyTitle: 'Không có hồ sơ phù hợp',
          })}
        `,
      });
      document.getElementById('lc-list-type')?.addEventListener('change', (event) => {
        state.lcTypeId = event.target.value;
        state.page = 1;
        render();
      });
      document.getElementById('lc-list-from').value = state.fromDate || '';
      document.getElementById('lc-list-to').value = state.toDate || '';
      document.getElementById('lc-list-from')?.addEventListener('change', (event) => {
        state.fromDate = event.target.value;
        render();
      });
      document.getElementById('lc-list-to')?.addEventListener('change', (event) => {
        state.toDate = event.target.value;
        render();
      });
      document.getElementById('lc-list-assignee')?.addEventListener('change', (event) => {
        state.assigneeId = event.target.value;
        state.page = 1;
        render();
      });
      document.getElementById('lc-list-sort')?.addEventListener('change', (event) => {
        state.sortBy = event.target.value;
        state.page = 1;
        render();
      });
      bindDataTableEvents({
        idPrefix: 'application-list',
        onSearch: (value) => { state.search = value; state.page = 1; render(); },
        onStatusChange: (value) => { state.statusId = value; state.page = 1; render(); },
        onPrevPage: () => { state.page = Math.max(1, state.page - 1); render(); },
        onNextPage: () => { state.page += 1; render(); },
        onViewModeChange: (value) => { state.viewMode = value; render(); },
      });
    } catch (error) {
      renderShell({
        pageTitle: 'Danh sách hồ sơ L/C',
        contentHtml: `<div class="ds-card p-5" role="alert">${escapeHtml(error.message)}<button id="application-list-retry" class="ds-btn ds-btn-secondary ds-btn-sm ml-3">Thử lại</button></div>`,
      });
      document.getElementById('application-list-retry')?.addEventListener('click', render);
    }
  };
  await render();
}

async function mountCreateApplication({ session, renderShell, route }) {
  const isEdit = route.screen === 'edit-request';
  const customerId = session.user.entityId;
  const [optionsResponse, existingResponse] = await Promise.all([
    getCreateOptions({ customerId }),
    isEdit ? getLcRequestById(route.requestId, { customerId }) : Promise.resolve(null),
  ]);
  const options = optionsResponse.data;
  const existing = existingResponse?.data?.request || null;
  const values = existing ? {
    beneficiaryId: existing.beneficiaryId,
    lcTypeId: existing.lcTypeId,
    creditLimitId: existing.creditLimitId || '',
    contractNumber: existing.contractNumber,
    contractSigningDate: existing.contractSigningDate,
    importPurpose: existing.importPurpose,
    goodsDescription: existing.goodsDescription,
    requestedAmount: existing.requestedAmount,
    currency: existing.currency,
    requestedDepositRate: existing.requestedDepositRate,
    note: existing.note,
  } : {
    beneficiaryId: '',
    lcTypeId: '',
    creditLimitId: '',
    contractNumber: '',
    contractSigningDate: '',
    importPurpose: '',
    goodsDescription: '',
    requestedAmount: '',
    currency: options.currencies?.[0] || 'USD',
    requestedDepositRate: '',
    note: '',
  };

  renderShell({
    breadcrumbs: [{ label: 'Danh sách hồ sơ', path: '/customer/lc' }, { label: isEdit ? 'Chỉnh sửa hồ sơ' : 'Tạo yêu cầu mở L/C' }],
    pageTitle: isEdit ? 'Chỉnh sửa hồ sơ mở L/C' : 'Tạo yêu cầu mở L/C',
    pageSubtitle: 'Nhập dữ liệu hồ sơ theo các trường HOSOLC. Chứng từ được quản lý riêng theo hồ sơ.',
    contentHtml: renderRequestForm({ options, values, mode: isEdit ? 'edit' : 'create' }),
  });

  const form = document.getElementById('lc-request-form');
  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const submit = document.getElementById('lc-request-submit');
    submit.disabled = true;
    submit.textContent = 'Đang lưu…';
    const formData = formValues(form);
    const payload = {
      ...formData,
      requestedAmount: Number(formData.requestedAmount),
      requestedDepositRate: Number(formData.requestedDepositRate),
      creditLimitId: formData.creditLimitId || null,
    };
    try {
      const response = isEdit
        ? await updateLcRequest(route.requestId, payload, { customerId })
        : await createLcRequest(payload, { customerId });
      showToast({ type: 'success', title: isEdit ? 'Đã lưu hồ sơ' : 'Đã tạo bản nháp', message: response.message });
      window.location.hash = `#/customer/lc/${encodeURIComponent(response.data.requestId || route.requestId)}`;
    } catch (error) {
      const details = error.payload?.error?.details || [];
      showFieldErrors(form, details);
      showToast({ type: 'error', title: 'Không thể lưu hồ sơ', message: error.message });
      submit.disabled = false;
      submit.textContent = isEdit ? 'Lưu thay đổi' : 'Lưu bản nháp';
    }
  });
}

async function mountApplicationDetail({ session, renderShell, route }) {
  const customerId = session.user.actorCode === ACTOR_CODES.CUSTOMER ? session.user.entityId : null;
  const [detailResponse, historyResponse] = await Promise.all([
    getApplicationDetail(route.requestId, { customerId }),
    getApplicationHistory(route.requestId),
  ]);
  const record = detailResponse.data;
  const request = record;
  const actorCode = session.user.actorCode;
  const links = applicationActionsHtml(route.path, request.statusId, actorCode, route.requestId);
  const actions = [
    ...(actorCode === ACTOR_CODES.CUSTOMER && request.statusId === 'TT01'
      ? [`<button type="button" class="ds-btn ds-btn-primary ds-btn-sm" id="submit-application">Nộp hồ sơ</button>`]
      : []),
    ...(actorCode === ACTOR_CODES.TRADE_OPS
      ? [`<a href="#/trade-ops/lc/${encodeURIComponent(route.requestId)}/check" class="ds-btn ds-btn-primary ds-btn-sm">Kiểm tra hồ sơ</a>`]
      : []),
    links,
  ].join('');
  const documentRows = record.documents || [];
  const info = [
    ['Khách hàng', request.customerName],
    ['Bên thụ hưởng', request.beneficiaryName],
    ['Loại L/C', request.lcTypeName],
    ['Hợp đồng ngoại thương', request.contractNumber],
    ['Ngày ký hợp đồng', formatDate(request.contractSigningDate)],
    ['Mục đích nhập khẩu', request.importPurpose],
    ['Mô tả hàng hóa', request.goodsDescription],
    ['Số tiền đề nghị', formatCurrency(request.requestedAmount, request.currency)],
    ['Tỷ lệ ký quỹ đề nghị', `${request.requestedDepositRate}%`],
    ['Hạn mức', request.creditLimitId || 'Chưa gắn hạn mức'],
    ['Nhân viên phụ trách', request.assignedOfficerName],
    ['Ngày tạo / nộp', `${formatDateTime(request.createdAt)} / ${formatDateTime(request.submittedAt)}`],
  ];

  renderShell({
    breadcrumbs: [{ label: 'Danh sách hồ sơ', path: actorCode === ACTOR_CODES.CUSTOMER ? '/customer/lc' : actorCode === ACTOR_CODES.TRADE_OPS ? '/trade-ops/applications' : actorCode === ACTOR_CODES.CREDIT ? '/credit/applications' : actorCode === ACTOR_CODES.MANAGER ? '/manager/applications' : '/admin/applications' }, { label: route.requestId }],
    pageTitle: `Hồ sơ ${request.requestId}`,
    pageSubtitle: `${request.customerName} • ${request.contractNumber}`,
    pageActionsHtml: actions,
    contentHtml: `
      <div class="grid grid-cols-1 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,0.8fr)] gap-5">
        <div class="space-y-5">
          <section class="ds-card p-5">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div><p class="text-xs text-ink-muted">Trạng thái hiện tại</p><div class="mt-2">${renderStatusBadge(request.statusId, request.statusName)}</div></div>
              <p class="font-mono text-xs text-ink-muted" translate="no">${escapeHtml(request.requestId)}</p>
            </div>
            <dl class="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
              ${info.map(([label, value]) => `<div><dt class="text-xs text-ink-muted">${escapeHtml(label)}</dt><dd class="mt-1 text-sm font-medium text-ink break-words">${escapeHtml(value || '—')}</dd></div>`).join('')}
            </dl>
          </section>
          ${renderPageTable({
            idPrefix: 'application-documents',
            title: 'Chứng từ đã nộp',
            rows: documentRows,
            columns: [
              escapeColumn('tenChungTu', 'Tên chứng từ'),
              escapeColumn('tenFile', 'Tệp'),
              escapeColumn('phienBan', 'Phiên bản'),
              escapeColumn('trangThaiKiemTra', 'Kết quả kiểm tra'),
              { key: 'actions', label: 'Tệp', render: (row) => `<button type="button" class="ds-btn ds-btn-secondary ds-btn-sm" data-download-id="${escapeHtml(row.maChungTu)}">Tải xuống</button>` },
            ],
          })}
          <section class="ds-card p-5"><h2 class="text-base font-bold text-ink mb-4">Lịch sử xử lý</h2>${renderTimeline(historyResponse.data)}</section>
        </div>
        <aside class="space-y-5">
          <section class="ds-card p-5">
            <h2 class="text-base font-bold text-ink">Các bước liên quan</h2>
            <div class="mt-4 grid gap-2">
              ${actorCode === ACTOR_CODES.CUSTOMER ? `<a class="ds-btn ds-btn-secondary justify-start" href="#/customer/lc/${encodeURIComponent(route.requestId)}/documents">${iconSvg('document', 'w-4 h-4')}Chứng từ & bổ sung</a>` : ''}
              ${actorCode === ACTOR_CODES.TRADE_OPS ? `<a class="ds-btn ds-btn-secondary justify-start" href="#/trade-ops/lc/${encodeURIComponent(route.requestId)}/documents">Chứng từ hồ sơ</a><a class="ds-btn ds-btn-secondary justify-start" href="#/trade-ops/lc/${encodeURIComponent(route.requestId)}/check">Kiểm tra hồ sơ</a><a class="ds-btn ds-btn-secondary justify-start" href="#/trade-ops/lc/${encodeURIComponent(route.requestId)}/assessment">Thẩm định điều kiện</a>` : ''}
              ${actorCode === ACTOR_CODES.CREDIT ? `<a class="ds-btn ds-btn-secondary justify-start" href="#/credit/lc/${encodeURIComponent(route.requestId)}/assessment">Thẩm định hạn mức & tài sản bảo đảm</a>` : ''}
              ${actorCode === ACTOR_CODES.MANAGER ? `<a class="ds-btn ds-btn-secondary justify-start" href="#/manager/approvals/${encodeURIComponent(route.requestId)}">Phê duyệt hồ sơ</a>` : ''}
              ${actorCode === ACTOR_CODES.TRADE_OPS ? `<a class="ds-btn ds-btn-secondary justify-start" href="#/trade-ops/lc/${encodeURIComponent(route.requestId)}/payments">Ký quỹ & phí</a><a class="ds-btn ds-btn-secondary justify-start" href="#/trade-ops/lc/${encodeURIComponent(route.requestId)}/draft">Soạn thư tín dụng</a><a class="ds-btn ds-btn-secondary justify-start" href="#/trade-ops/lc/${encodeURIComponent(route.requestId)}/issue">Kiểm tra & phát hành</a>` : ''}
            </div>
          </section>
          <section class="ds-card p-5">
            <h2 class="text-base font-bold text-ink">Thông tin nghiệp vụ liên quan</h2>
            <dl class="mt-4 space-y-3 text-sm">
              <div class="flex justify-between gap-3"><dt class="text-ink-muted">Số phê duyệt</dt><dd class="font-medium text-ink">${record.approvals?.length || 0}</dd></div>
              <div class="flex justify-between gap-3"><dt class="text-ink-muted">Khoản ký quỹ</dt><dd class="font-medium text-ink">${record.deposits?.length || 0}</dd></div>
              <div class="flex justify-between gap-3"><dt class="text-ink-muted">Khoản phí</dt><dd class="font-medium text-ink">${record.fees?.length || 0}</dd></div>
              <div class="flex justify-between gap-3"><dt class="text-ink-muted">L/C</dt><dd class="font-medium text-ink">${record.letterOfCredit ? escapeHtml(record.letterOfCredit.soLC) : 'Chưa phát hành'}</dd></div>
            </dl>
          </section>
        </aside>
      </div>
    `,
  });
  bindDownloadActions(customerId);

  document.getElementById('submit-application')?.addEventListener('click', () => {
    openConfirmModal({
      title: 'Nộp hồ sơ lên ngân hàng?',
      description: 'Sau khi nộp, Trade Ops sẽ tiếp nhận và kiểm tra chứng từ. Hãy đảm bảo hồ sơ có đủ chứng từ bắt buộc.',
      confirmLabel: 'Nộp hồ sơ',
      onConfirm: async () => {
        const result = await submitLcRequest(route.requestId, { customerId: session.user.entityId });
        showToast({ type: 'success', title: 'Đã nộp hồ sơ', message: result.message });
        await mountApplicationDetail({ session, renderShell, route });
      },
    });
  });
}

async function mountDocuments({ session, renderShell, route }) {
  const customerId = session.user.actorCode === ACTOR_CODES.CUSTOMER ? session.user.entityId : null;
  const requestedId = route.requestId || '';
  const response = session.user.actorCode === ACTOR_CODES.CUSTOMER
    ? await getLcRequests({ customerId: session.user.entityId, pageSize: 100 })
    : await listApplications({ page: 1, size: 100 });
  const requests = response.data.items || response.data;
  const selectedId = route.requestId || requests[0]?.requestId || '';
  if (!selectedId) {
    renderShell({ pageTitle: 'Chứng từ & bổ sung', contentHtml: renderInlineNotice('Chưa có hồ sơ để quản lý chứng từ.') });
    return;
  }
  const details = await getApplicationDetail(selectedId, { customerId });
  const record = details.data;
  const isCustomer = session.user.actorCode === ACTOR_CODES.CUSTOMER;
  const allDocuments = record.documents || [];
  const allSupplements = record.supplements || [];
  const documentTypes = (await getCustomerDocuments({ customerId: customerId || 'KHDN001', requestId: selectedId })).data.documentTypes || [];

  renderShell({
    breadcrumbs: [{ label: 'Hồ sơ L/C', path: isCustomer ? '/customer/lc' : '/trade-ops/intake' }, { label: 'Chứng từ & bổ sung' }],
    pageTitle: 'Quản lý chứng từ và bổ sung hồ sơ',
    pageSubtitle: `Hồ sơ ${selectedId} • ${record.contractNumber}`,
    contentHtml: `
      ${isCustomer && !requestedId ? `<section class="ds-card p-4"><label for="document-request-select" class="ds-label">Chọn hồ sơ</label><select id="document-request-select" class="ds-select">${requests.map((item) => `<option value="${escapeHtml(item.requestId)}" ${item.requestId === selectedId ? 'selected' : ''}>${escapeHtml(item.requestId)} — ${escapeHtml(item.contractNumber)}</option>`).join('')}</select></section>` : ''}
      ${!isCustomer ? renderInlineNotice('Chế độ Trade Ops: xem chứng từ để kiểm tra. Không tạo yêu cầu bổ sung từ màn hình khách hàng.', 'warning') : ''}
      <div class="grid grid-cols-1 xl:grid-cols-2 gap-5">
        ${renderPageTable({
          idPrefix: 'documents-list',
          title: 'Chứng từ hồ sơ',
          rows: allDocuments,
          columns: [
            escapeColumn('tenChungTu', 'Tên chứng từ'),
            escapeColumn('tenFile', 'Tệp'),
            escapeColumn('dungLuongFile', 'Dung lượng', (row) => escapeHtml(formatFileSize(row.dungLuongFile))),
            escapeColumn('phienBan', 'Phiên bản'),
            escapeColumn('trangThaiKiemTra', 'Kiểm tra'),
            { key: 'actions', label: 'Tệp', render: (row) => `<button type="button" class="ds-btn ds-btn-secondary ds-btn-sm" data-download-id="${escapeHtml(row.maChungTu)}">Tải xuống</button>` },
          ],
        })}
        <section class="ds-card p-5">
          <h2 class="text-base font-bold text-ink">Yêu cầu bổ sung</h2>
          <div class="mt-4 space-y-3">
            ${allSupplements.length ? allSupplements.map((item) => `
              <article class="rounded-lg border border-line p-4">
                <div class="flex flex-wrap justify-between gap-2"><p class="text-sm font-semibold text-ink">${escapeHtml(item.maYeuCauBS)}</p><span class="ds-badge ${item.trangThaiPhanHoi === 'DA_PHAN_HOI' ? 'ds-badge-success' : 'ds-badge-warning'}">${escapeHtml(item.trangThaiPhanHoi)}</span></div>
                <p class="mt-2 text-sm text-ink-secondary">${escapeHtml(item.noiDungYeuCau)}</p>
                <p class="mt-2 text-xs text-ink-muted">Hạn phản hồi: ${escapeHtml(formatDateTime(item.hanBoSung))}</p>
                ${isCustomer && item.trangThaiPhanHoi !== 'DA_PHAN_HOI' ? `
                  <form class="supplement-response-form mt-4" data-supplement-id="${escapeHtml(item.maYeuCauBS)}">
                    <label class="ds-label" for="response-${escapeHtml(item.maYeuCauBS)}">Nội dung phản hồi</label>
                    <textarea id="response-${escapeHtml(item.maYeuCauBS)}" name="responseContent" class="ds-textarea" required minlength="10"></textarea>
                    <button class="ds-btn ds-btn-primary ds-btn-sm mt-3" type="submit">Gửi phản hồi</button>
                  </form>` : item.noiDungPhanHoi ? `<p class="mt-3 text-xs text-ink-secondary"><strong>Đã phản hồi:</strong> ${escapeHtml(item.noiDungPhanHoi)}</p>` : ''}
              </article>`).join('') : '<p class="text-sm text-ink-muted">Không có yêu cầu bổ sung.</p>'}
          </div>
        </section>
        ${isCustomer ? `
          <section class="ds-card p-5 xl:col-span-2">
            <h2 class="text-base font-bold text-ink">Tải lên hoặc thay thế chứng từ</h2>
            <p class="mt-1 text-xs text-ink-muted">Giới hạn 10 MB và PDF/PNG/JPEG là đề xuất đang chờ Backend xác nhận. Tệp chỉ được giữ trong phiên mock.</p>
            <form id="document-upload-form" class="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4" novalidate>
              <label><span class="ds-label">Loại chứng từ *</span><select name="documentTypeId" class="ds-select" required><option value="">Chọn loại chứng từ</option>${documentTypes.map((type) => `<option value="${escapeHtml(type.documentTypeId)}">${escapeHtml(type.name)}${type.isMandatory ? ' — Bắt buộc' : ''}</option>`).join('')}</select></label>
              <label><span class="ds-label">Số hiệu chứng từ *</span><input class="ds-input" name="documentNumber" required /></label>
              <label class="md:col-span-2"><span class="ds-label">Tên chứng từ *</span><input class="ds-input" name="documentName" required /></label>
              <label class="md:col-span-2"><span class="ds-label">Chọn tệp *</span><input class="ds-input" name="file" type="file" accept=".pdf,.png,.jpg,.jpeg" required /></label>
              <label class="md:col-span-2"><span class="ds-label">Ghi chú</span><textarea class="ds-textarea" name="note"></textarea></label>
              <div class="md:col-span-2 flex justify-end"><button class="ds-btn ds-btn-primary" type="submit" id="document-upload-submit">Tải chứng từ</button></div>
            </form>
          </section>` : ''}
      </div>
    `,
  });
  document.getElementById('document-request-select')?.addEventListener('change', (event) => {
    window.location.hash = `#/customer/lc/${encodeURIComponent(event.target.value)}/documents`;
  });

  document.querySelectorAll('.supplement-response-form').forEach((form) => {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const formData = new FormData(form);
      try {
        const response = await respondToSupplement(form.dataset.supplementId, { responseContent: formData.get('responseContent') }, { customerId: session.user.entityId });
        showToast({ type: 'success', title: 'Đã gửi phản hồi', message: response.message });
        mountDocuments({ session, renderShell, route });
      } catch (error) {
        showToast({ type: 'error', title: 'Không thể gửi phản hồi', message: error.message });
      }
    });
  });
  bindDownloadActions(customerId);

  document.getElementById('document-upload-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = document.getElementById('document-upload-submit');
    const file = form.elements.file.files[0];
    const fileError = validateDocumentFile(file);
    if (fileError) {
      showToast({ type: 'error', title: 'Không thể tải tệp', message: fileError.message });
      form.elements.file.focus();
      return;
    }
    submit.disabled = true;
    const data = new FormData(form);
    try {
      const response = await uploadDocument(selectedId, data, { customerId: session.user.entityId });
      showToast({ type: 'success', title: 'Đã tải chứng từ', message: response.message });
      mountDocuments({ session, renderShell, route });
    } catch (error) {
      showToast({ type: 'error', title: 'Không thể tải chứng từ', message: error.message });
      submit.disabled = false;
    }
  });
}

export async function mountLcApplicationPage({ session, renderShell, route }) {
  if (['application-list', 'supplement-list', 'proposal-list', 'assessment-list', 'issuance-list'].includes(route.screen)) return mountApplicationList({ session, renderShell, route });
  if (route.screen === 'create-request' || route.screen === 'edit-request') return mountCreateApplication({ session, renderShell, route });
  if (route.screen === 'application-detail') return mountApplicationDetail({ session, renderShell, route });
  if (route.screen === 'documents') return mountDocuments({ session, renderShell, route });
  throw new Error(`Unknown application screen: ${route.screen}`);
}
