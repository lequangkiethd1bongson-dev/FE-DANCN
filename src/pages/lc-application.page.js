import { bindDataTableEvents, renderDataTableCard } from '../components/data-table.js';
import { openConfirmModal } from '../components/modal.js';
import { renderPageTable, renderFormFields, renderInlineNotice, renderTimeline, formValues, showFieldErrors, escapeColumn } from '../components/page-helpers.js';
import { renderDomainBadge, renderStatusBadge } from '../components/badge.js';
import { showToast } from '../components/toast.js';
import { ACTOR_CODES } from '../constants/actors.js';
import { getMasterOptions } from '../services/master-data.service.js';
import { getCustomerDocuments, uploadDocument, respondToSupplement, validateDocumentFile, downloadDocument } from '../services/document.service.js';
import {
  createLcRequest,
  getCreateOptions,
  getLcRequestById,
  getLcRequests,
  submitLcRequest,
  updateLcRequest,
} from '../services/lc-request.service.js';
import { downloadLetterOfCreditPdf, getApplicationDetail, getApplicationHistory, listApplications } from '../services/workflow.service.js';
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

function renderLifecycleStepper(statusId) {
  const steps = [
    { key: 'TT01', label: 'Khởi tạo', sub: 'Bản nháp' },
    { key: 'TT02', label: 'Tiếp nhận', sub: 'Chờ phân công' },
    { key: 'TT03', label: 'Kiểm tra', sub: statusId === 'TT04' ? 'Cần bổ sung' : 'Chứng từ' },
    { key: 'TT05', label: 'Thẩm định', sub: 'Tín dụng' },
    { key: 'TT06', label: 'Phê duyệt', sub: 'Cấp quản lý' },
    { key: 'TT07', label: 'Ký quỹ & Phí', sub: 'Chờ hoàn tất' },
    { key: 'TT08', label: 'Phát hành', sub: 'Thư tín dụng' },
  ];
  const orderMap = { TT01: 0, TT02: 1, TT03: 2, TT04: 2, TT05: 3, TT06: 4, TT07: 5, TT08: 6, TT09: -1 };
  const currentIdx = orderMap[statusId] ?? 0;

  return `
    <section class="ds-card p-5" aria-label="Tiến độ xử lý hồ sơ">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h2 class="text-sm font-bold text-ink">Tiến độ xử lý hồ sơ</h2>
        ${statusId === 'TT09' ? '<span class="text-xs font-semibold text-status-error">Hồ sơ đã bị từ chối</span>' : ''}
      </div>
      <ol class="lc-stepper">
        ${steps.map((step, idx) => {
          const isRejected = statusId === 'TT09' && idx === 4;
          const isDone = statusId !== 'TT09' && (idx < currentIdx || statusId === 'TT08');
          const isCurrent = statusId !== 'TT09' && statusId !== 'TT08' && idx === currentIdx;
          const cls = isRejected ? 'lc-step--rejected' : isDone ? 'lc-step--done' : isCurrent ? 'lc-step--current' : '';
          return `
            <li class="lc-step ${cls}">
              <div class="flex items-center justify-between gap-1.5">
                <span class="text-[11px] font-mono font-semibold text-ink-muted">0${idx + 1}</span>
                <span class="text-[11px] font-semibold ${isRejected ? 'text-status-error' : isDone ? 'text-status-success' : isCurrent ? 'text-primary' : 'text-ink-muted'}">
                  ${isRejected ? 'Từ chối' : isDone ? 'Hoàn tất' : isCurrent ? 'Hiện tại' : 'Chờ'}
                </span>
              </div>
              <p class="text-xs font-bold text-ink">${escapeHtml(step.label)}</p>
              <p class="text-[11px] text-ink-secondary truncate">${escapeHtml(step.sub)}</p>
            </li>`;
        }).join('')}
      </ol>
    </section>
  `;
}

function renderRequestForm({ requestId = '', options, values = {}, mode = 'create' }) {
  const fields = requestFields(options, values);
  return `
    <div class="grid grid-cols-1 xl:grid-cols-[minmax(0,1.6fr)_minmax(280px,0.75fr)] gap-5 items-start">
      <section class="ds-card overflow-hidden">
        <div class="ds-card-header-band flex items-center gap-3">
          <span class="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
            ${iconSvg('document', 'w-5 h-5')}
          </span>
          <div>
            <h2 class="text-base font-bold text-ink">${mode === 'edit' ? 'Cập nhật yêu cầu mở L/C' : 'Thông tin yêu cầu mở L/C'}</h2>
            <p class="mt-0.5 text-xs text-ink-secondary">Vui lòng điền đầy đủ thông tin hợp đồng ngoại thương, bên thụ hưởng và giá trị đề nghị mở L/C.</p>
          </div>
        </div>
        <form id="lc-request-form" class="p-5 sm:p-6" novalidate>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            ${renderFormFields(fields, values, {}, { prefix: 'lc-request-form' })}
          </div>
          <div class="mt-6 pt-5 border-t border-line flex flex-wrap justify-end gap-2.5">
            <a href="#/customer/lc" class="ds-btn ds-btn-secondary">Hủy bỏ</a>
            <button type="submit" class="ds-btn ds-btn-primary" id="lc-request-submit">${mode === 'edit' ? 'Lưu thay đổi' : 'Lưu bản nháp'}</button>
          </div>
        </form>
      </section>
      <aside class="ds-card overflow-hidden">
        <div class="ds-card-header-band">
          <h3 class="text-sm font-bold text-ink">Hướng dẫn lập hồ sơ</h3>
          <p class="text-xs text-ink-secondary mt-0.5">Quy trình chuẩn bị hồ sơ mở thư tín dụng</p>
        </div>
        <div class="p-5 space-y-4 text-xs text-ink-secondary leading-relaxed">
          <div class="flex items-start gap-2.5">
            <span class="w-5 h-5 rounded-full bg-primary-soft text-primary font-mono font-bold flex items-center justify-center shrink-0">1</span>
            <p><strong class="text-ink">Lưu thông tin đề nghị:</strong> Khởi tạo bản nháp với đầy đủ thông tin hợp đồng, hàng hóa và tỷ lệ ký quỹ.</p>
          </div>
          <div class="flex items-start gap-2.5">
            <span class="w-5 h-5 rounded-full bg-primary-soft text-primary font-mono font-bold flex items-center justify-center shrink-0">2</span>
            <p><strong class="text-ink">Tải chứng từ bắt buộc:</strong> Đính kèm Đơn đề nghị mở L/C và Hợp đồng ngoại thương ở bước quản lý chứng từ.</p>
          </div>
          <div class="flex items-start gap-2.5">
            <span class="w-5 h-5 rounded-full bg-primary-soft text-primary font-mono font-bold flex items-center justify-center shrink-0">3</span>
            <p><strong class="text-ink">Nộp hồ sơ lên ngân hàng:</strong> Kiểm tra lại thông số và gửi hồ sơ để Thanh toán Quốc tế tiếp nhận.</p>
          </div>
        </div>
      </aside>
    </div>
  `;
}

function bindDownloadActions(customerId = null) {
  document.querySelectorAll('[data-download-id]').forEach((button) => {
    button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        const response = await downloadDocument(button.dataset.downloadId, {
          customerId,
          fileName: button.dataset.fileName || '',
        });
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

  let cachedMasterOptions = null;
  const render = async () => {
    renderShell({
      breadcrumbs: [{ label: 'Tổng quan', path: isCustomer ? '/customer/dashboard' : listRoute }, { label: 'Danh sách hồ sơ L/C' }],
      pageTitle: 'Danh sách hồ sơ L/C',
      pageSubtitle: isCustomer ? 'Tra cứu hồ sơ thuộc doanh nghiệp đang đăng nhập.' : 'Tra cứu hồ sơ trong phạm vi công việc được phân quyền.',
      pageActionsHtml: isCustomer ? `<a href="#/customer/lc/create" class="ds-btn ds-btn-primary ds-btn-sm">${iconSvg('plus-circle', 'w-4 h-4')}Tạo yêu cầu</a>` : '',
      contentHtml: '<div class="ds-card p-6"><p role="status" class="text-sm text-ink-secondary">Đang tải hồ sơ…</p></div>',
    });
    try {
      const [response, masterOptions] = await Promise.all([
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
        cachedMasterOptions ? Promise.resolve(cachedMasterOptions) : getMasterOptions(),
      ]);
      cachedMasterOptions = masterOptions;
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
          <section class="ds-card overflow-hidden">
            <div class="ds-card-header-band flex items-center gap-2.5">
              <span class="text-primary">${iconSvg('search', 'w-4 h-4')}</span>
              <div>
                <h2 class="text-sm font-bold text-ink">Bộ lọc hồ sơ nâng cao</h2>
                <p class="text-xs text-ink-secondary">Lọc danh sách theo loại L/C, khoảng thời gian, thứ tự sắp xếp và nhân sự phụ trách</p>
              </div>
            </div>
            <div class="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
              <label class="ds-field"><span class="ds-label">Loại L/C</span><select id="lc-list-type" class="ds-select"><option value="ALL">Tất cả loại L/C</option>${masterOptions.lcTypes.map((row) => `<option value="${escapeHtml(row.maLoaiLC)}" ${state.lcTypeId === row.maLoaiLC ? 'selected' : ''}>${escapeHtml(row.tenLoaiLC)}</option>`).join('')}</select></label>
              <label class="ds-field"><span class="ds-label">Ngày từ</span><input id="lc-list-from" type="date" class="ds-input" /></label>
              <label class="ds-field"><span class="ds-label">Ngày đến</span><input id="lc-list-to" type="date" class="ds-input" /></label>
              <label class="ds-field"><span class="ds-label">Sắp xếp</span><select id="lc-list-sort" class="ds-select"><option value="created-newest" ${state.sortBy === 'created-newest' ? 'selected' : ''}>Ngày tạo mới nhất</option><option value="created-oldest" ${state.sortBy === 'created-oldest' ? 'selected' : ''}>Ngày tạo cũ nhất</option><option value="amount-high" ${state.sortBy === 'amount-high' ? 'selected' : ''}>Số tiền cao nhất</option><option value="amount-low" ${state.sortBy === 'amount-low' ? 'selected' : ''}>Số tiền thấp nhất</option></select></label>
              ${isCustomer ? '' : `<label class="ds-field"><span class="ds-label">Nhân viên phụ trách</span><select id="lc-list-assignee" class="ds-select"><option value="ALL">Tất cả nhân viên</option>${masterOptions.employees.map((employee) => `<option value="${escapeHtml(employee.maNV)}" ${state.assigneeId === employee.maNV ? 'selected' : ''}>${escapeHtml(employee.hoTen)}</option>`).join('')}</select></label>`}
            </div>
          </section>
          ${renderDataTableCard({
            idPrefix: 'application-list',
            title: 'Hồ sơ trong quy trình',
            subtitle: 'Mở mã hồ sơ để xem chi tiết và thao tác theo vai trò.',
            searchValue: state.search,
            searchPlaceholder: 'Mã hồ sơ, doanh nghiệp, bên thụ hưởng, hợp đồng…',
            statusFilterValue: state.statusId,
            statusOptions: masterOptions.statuses,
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
    pageSubtitle: 'Nhập thông tin hồ sơ đề nghị mở thư tín dụng. Chứng từ đính kèm sẽ được quản lý ở bước tiếp theo.',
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
    ...(request.statusId === 'TT08' && record.letterOfCredit
      ? [`<button type="button" class="ds-btn ds-btn-primary ds-btn-sm" id="btn-export-lc-pdf">${iconSvg('document', 'w-4 h-4')}Xuất L/C (PDF)</button>`]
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
      ${renderLifecycleStepper(request.statusId)}
      <div class="grid grid-cols-1 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,0.8fr)] gap-5">
        <div class="space-y-5">
          <section class="ds-card overflow-hidden">
            <div class="ds-card-header-band flex flex-wrap items-center justify-between gap-4">
              <div>
                <p class="text-xs font-medium text-ink-muted">Giá trị đề nghị mở L/C</p>
                <p class="mt-1 text-2xl font-bold font-mono text-ink tabular-nums">${escapeHtml(formatCurrency(request.requestedAmount, request.currency))}</p>
              </div>
              <div class="flex flex-wrap items-center gap-3">
                <div class="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs">
                  <span class="text-ink-muted">Ký quỹ đề nghị:</span>
                  <strong class="font-mono text-ink ml-1">${escapeHtml(request.requestedDepositRate)}%</strong>
                </div>
                ${renderStatusBadge(request.statusId, request.statusName)}
              </div>
            </div>
            <div class="p-5">
              <dl class="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                ${info.map(([label, value]) => `<div class="rounded-lg bg-surface-subtle/40 px-3.5 py-2.5"><dt class="text-[11px] font-medium text-ink-muted">${escapeHtml(label)}</dt><dd class="mt-1 text-sm font-medium text-ink break-words">${escapeHtml(value || '—')}</dd></div>`).join('')}
              </dl>
            </div>
          </section>
          ${renderPageTable({
            idPrefix: 'application-documents',
            title: 'Chứng từ đã nộp',
            rows: documentRows,
            columns: [
              escapeColumn('tenChungTu', 'Tên chứng từ'),
              escapeColumn('tenFile', 'Tệp'),
              escapeColumn('phienBan', 'Phiên bản', (row) => `v${escapeHtml(row.phienBan ?? 1)}`),
              escapeColumn('trangThaiKiemTra', 'Kết quả kiểm tra', (row) => renderDomainBadge(row.trangThaiKiemTra)),
              { key: 'actions', label: 'Tệp', cardRole: 'action', render: (row) => `<button type="button" class="ds-btn ds-btn-secondary ds-btn-sm" data-download-id="${escapeHtml(row.maChungTu)}" data-file-name="${escapeHtml(row.tenFile || '')}">Tải xuống</button>` },
            ],
          })}
          <section class="ds-card overflow-hidden">
            <div class="ds-card-header-band"><h2 class="text-base font-bold text-ink">Lịch sử xử lý</h2></div>
            <div class="p-5">${renderTimeline(historyResponse.data)}</div>
          </section>
        </div>
        <aside class="space-y-5">
          <section class="ds-card overflow-hidden">
            <div class="ds-card-header-band">
              <h2 class="text-base font-bold text-ink">Các bước liên quan</h2>
              <p class="text-xs text-ink-secondary mt-0.5">Điều hướng nhanh tới màn hình xử lý</p>
            </div>
            <div class="p-4 grid gap-2">
              ${actorCode === ACTOR_CODES.CUSTOMER ? `<a class="ds-btn ds-btn-secondary justify-start" href="#/customer/lc/${encodeURIComponent(route.requestId)}/documents">${iconSvg('document', 'w-4 h-4 text-primary')}Chứng từ & bổ sung</a>` : ''}
              ${actorCode === ACTOR_CODES.TRADE_OPS ? `<a class="ds-btn ds-btn-secondary justify-start" href="#/trade-ops/lc/${encodeURIComponent(route.requestId)}/documents">${iconSvg('document', 'w-4 h-4 text-primary')}Chứng từ hồ sơ</a><a class="ds-btn ds-btn-secondary justify-start" href="#/trade-ops/lc/${encodeURIComponent(route.requestId)}/check">${iconSvg('check-circle', 'w-4 h-4 text-primary')}Kiểm tra hồ sơ</a><a class="ds-btn ds-btn-secondary justify-start" href="#/trade-ops/lc/${encodeURIComponent(route.requestId)}/assessment">${iconSvg('scale', 'w-4 h-4 text-primary')}Thẩm định điều kiện</a>` : ''}
              ${actorCode === ACTOR_CODES.CREDIT ? `<a class="ds-btn ds-btn-secondary justify-start" href="#/credit/lc/${encodeURIComponent(route.requestId)}/assessment">${iconSvg('scale', 'w-4 h-4 text-primary')}Thẩm định hạn mức & tài sản bảo đảm</a>` : ''}
              ${actorCode === ACTOR_CODES.MANAGER ? `<a class="ds-btn ds-btn-secondary justify-start" href="#/manager/approvals/${encodeURIComponent(route.requestId)}">${iconSvg('check-circle', 'w-4 h-4 text-primary')}Phê duyệt hồ sơ</a>` : ''}
              ${actorCode === ACTOR_CODES.TRADE_OPS ? `<a class="ds-btn ds-btn-secondary justify-start" href="#/trade-ops/lc/${encodeURIComponent(route.requestId)}/payments">${iconSvg('shield-check', 'w-4 h-4 text-primary')}Ký quỹ & phí</a><a class="ds-btn ds-btn-secondary justify-start" href="#/trade-ops/lc/${encodeURIComponent(route.requestId)}/draft">${iconSvg('document', 'w-4 h-4 text-primary')}Soạn thư tín dụng</a><a class="ds-btn ds-btn-secondary justify-start" href="#/trade-ops/lc/${encodeURIComponent(route.requestId)}/issue">${iconSvg('globe', 'w-4 h-4 text-primary')}Kiểm tra & phát hành</a>` : ''}
            </div>
          </section>
          <section class="ds-card overflow-hidden">
            <div class="ds-card-header-band"><h2 class="text-base font-bold text-ink">Tổng hợp nghiệp vụ</h2></div>
            <dl class="p-5 space-y-3 text-sm">
              <div class="flex justify-between gap-3"><dt class="text-ink-muted">Số lần phê duyệt</dt><dd class="font-mono font-semibold text-ink">${record.approvals?.length || 0}</dd></div>
              <div class="flex justify-between gap-3"><dt class="text-ink-muted">Khoản ký quỹ</dt><dd class="font-mono font-semibold text-ink">${record.deposits?.length || 0}</dd></div>
              <div class="flex justify-between gap-3"><dt class="text-ink-muted">Khoản phí</dt><dd class="font-mono font-semibold text-ink">${record.fees?.length || 0}</dd></div>
              <div class="pt-3 border-t border-line flex justify-between items-center gap-3"><dt class="text-ink-muted">Số L/C phát hành</dt><dd class="font-mono font-semibold ${record.letterOfCredit ? 'text-primary' : 'text-ink-muted'}">${record.letterOfCredit ? escapeHtml(record.letterOfCredit.soLC) : 'Chưa phát hành'}</dd></div>
            </dl>
          </section>
        </aside>
      </div>
    `,
  });
  bindDownloadActions(customerId);

  document.getElementById('btn-export-lc-pdf')?.addEventListener('click', async (event) => {
    const btn = event.currentTarget;
    btn.disabled = true;
    try {
      const blob = await downloadLetterOfCreditPdf(route.requestId);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${record.letterOfCredit?.soLC || route.requestId}.pdf`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      showToast({ type: 'error', title: 'Không thể xuất PDF', message: error.message });
    } finally {
      btn.disabled = false;
    }
  });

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
  const isCustomer = session.user.actorCode === ACTOR_CODES.CUSTOMER;

  let requests = [];
  let selectedId = requestedId;
  let details;
  let documentTypes = [];

  if (requestedId) {
    const [detailRes, masterRes] = await Promise.all([
      getApplicationDetail(requestedId, { customerId }),
      isCustomer ? getMasterOptions() : Promise.resolve(null),
    ]);
    details = detailRes;
    documentTypes = isCustomer
      ? (masterRes?.documentTypes || []).map((t) => ({
          documentTypeId: t.maLoaiChungTu,
          name: t.tenLoaiChungTu,
          group: t.nhomChungTu,
          isMandatory: Boolean(t.batBuoc),
        }))
      : [];
  } else {
    const [listRes, masterRes] = await Promise.all([
      isCustomer ? getLcRequests({ customerId: session.user.entityId, pageSize: 100 }) : listApplications({ page: 1, size: 100 }),
      isCustomer ? getMasterOptions() : Promise.resolve(null),
    ]);
    requests = listRes.data.items || listRes.data;
    selectedId = requests[0]?.requestId || '';
    if (!selectedId) {
      renderShell({ pageTitle: 'Chứng từ & bổ sung', contentHtml: renderInlineNotice('Chưa có hồ sơ để quản lý chứng từ.') });
      return;
    }
    details = await getApplicationDetail(selectedId, { customerId });
    documentTypes = isCustomer
      ? (masterRes?.documentTypes || []).map((t) => ({
          documentTypeId: t.maLoaiChungTu,
          name: t.tenLoaiChungTu,
          group: t.nhomChungTu,
          isMandatory: Boolean(t.batBuoc),
        }))
      : [];
  }

  const record = details.data;
  const allDocuments = record.documents || [];
  const allSupplements = record.supplements || [];

  renderShell({
    breadcrumbs: [{ label: 'Hồ sơ L/C', path: isCustomer ? '/customer/lc' : '/trade-ops/intake' }, { label: 'Chứng từ & bổ sung' }],
    pageTitle: 'Quản lý chứng từ và bổ sung hồ sơ',
    pageSubtitle: `Hồ sơ ${selectedId} • ${record.contractNumber}`,
    contentHtml: `
      ${isCustomer && !requestedId ? `<section class="ds-card p-4"><label for="document-request-select" class="ds-label">Chọn hồ sơ</label><select id="document-request-select" class="ds-select">${requests.map((item) => `<option value="${escapeHtml(item.requestId)}" ${item.requestId === selectedId ? 'selected' : ''}>${escapeHtml(item.requestId)} — ${escapeHtml(item.contractNumber)}</option>`).join('')}</select></section>` : ''}
      ${!isCustomer ? renderInlineNotice('Chế độ xem dành cho bộ phận Thanh toán Quốc tế: đối chiếu tệp và trạng thái chứng từ đã tải lên.', 'info') : ''}
      <div class="grid grid-cols-1 xl:grid-cols-2 gap-5">
        ${renderPageTable({
          idPrefix: 'documents-list',
          title: 'Chứng từ hồ sơ',
          rows: allDocuments,
          columns: [
            escapeColumn('tenChungTu', 'Tên chứng từ'),
            escapeColumn('tenFile', 'Tệp'),
            escapeColumn('dungLuongFile', 'Dung lượng', (row) => escapeHtml(formatFileSize(row.dungLuongFile))),
            escapeColumn('phienBan', 'Phiên bản', (row) => `v${escapeHtml(row.phienBan ?? 1)}`),
            escapeColumn('trangThaiKiemTra', 'Kiểm tra', (row) => renderDomainBadge(row.trangThaiKiemTra)),
            { key: 'actions', label: 'Tệp', cardRole: 'action', render: (row) => `<button type="button" class="ds-btn ds-btn-secondary ds-btn-sm" data-download-id="${escapeHtml(row.maChungTu)}">Tải xuống</button>` },
          ],
        })}
        <section class="ds-card overflow-hidden">
          <div class="ds-card-header-band">
            <h2 class="text-base font-bold text-ink">Yêu cầu bổ sung</h2>
            <p class="text-xs text-ink-secondary mt-0.5">Phản hồi và giải trình theo yêu cầu của ngân hàng</p>
          </div>
          <div class="p-5 space-y-3">
            ${allSupplements.length ? allSupplements.map((item) => `
              <article class="rounded-xl border border-line border-l-4 ${item.trangThaiPhanHoi === 'DA_PHAN_HOI' ? 'border-l-status-success' : 'border-l-status-warning'} p-4 bg-surface">
                <div class="flex flex-wrap justify-between gap-2"><p class="text-sm font-bold font-mono text-ink">${escapeHtml(item.maYeuCauBS)}</p>${renderDomainBadge(item.trangThaiPhanHoi)}</div>
                <p class="mt-2 text-sm text-ink-secondary leading-relaxed">${escapeHtml(item.noiDungYeuCau)}</p>
                <p class="mt-2 text-xs text-ink-muted">Hạn phản hồi: <strong class="text-ink">${escapeHtml(formatDateTime(item.hanBoSung))}</strong></p>
                ${isCustomer && item.trangThaiPhanHoi !== 'DA_PHAN_HOI' ? `
                  <form class="supplement-response-form mt-4 pt-3 border-t border-line" data-supplement-id="${escapeHtml(item.maYeuCauBS)}">
                    <label class="ds-label" for="response-${escapeHtml(item.maYeuCauBS)}">Nội dung phản hồi</label>
                    <textarea id="response-${escapeHtml(item.maYeuCauBS)}" name="responseContent" class="ds-textarea" required minlength="10" placeholder="Nhập nội dung giải trình hoặc xác nhận chứng từ đã tải lên…"></textarea>
                    <button class="ds-btn ds-btn-primary ds-btn-sm mt-3" type="submit">Gửi phản hồi</button>
                  </form>` : item.noiDungPhanHoi ? `<div class="mt-3 rounded-lg bg-surface-subtle p-3 text-xs text-ink-secondary"><strong>Đã phản hồi:</strong> ${escapeHtml(item.noiDungPhanHoi)}</div>` : ''}
              </article>`).join('') : '<p class="text-sm text-ink-muted">Không có yêu cầu bổ sung.</p>'}
          </div>
        </section>
        ${isCustomer ? `
          <section class="ds-card overflow-hidden xl:col-span-2">
            <div class="ds-card-header-band flex items-center gap-3">
              <span class="w-9 h-9 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">${iconSvg('document', 'w-4 h-4')}</span>
              <div>
                <h2 class="text-base font-bold text-ink">Tải lên hoặc thay thế chứng từ</h2>
                <p class="mt-0.5 text-xs text-ink-muted">Hỗ trợ tệp định dạng PDF, PNG hoặc JPG/JPEG với dung lượng tối đa 10 MB mỗi tệp.</p>
              </div>
            </div>
            <form id="document-upload-form" class="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4" novalidate>
              <label><span class="ds-label">Loại chứng từ *</span><select name="documentTypeId" class="ds-select" required><option value="">Chọn loại chứng từ</option>${documentTypes.map((type) => `<option value="${escapeHtml(type.documentTypeId)}">${escapeHtml(type.name)}${type.isMandatory ? ' — Bắt buộc' : ''}</option>`).join('')}</select></label>
              <label><span class="ds-label">Số hiệu chứng từ *</span><input class="ds-input" name="documentNumber" required /></label>
              <label class="md:col-span-2"><span class="ds-label">Tên chứng từ *</span><input class="ds-input" name="documentName" required /></label>
              <div class="md:col-span-2 ds-upload-zone">
                <label class="block"><span class="ds-label">Chọn tệp đính kèm *</span><input class="ds-input py-1.5" name="file" type="file" accept=".pdf,.png,.jpg,.jpeg" required /></label>
              </div>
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
      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn?.disabled) return;
      if (submitBtn) submitBtn.disabled = true;
      const formData = new FormData(form);
      try {
        const response = await respondToSupplement(form.dataset.supplementId, { responseContent: formData.get('responseContent') }, { customerId: session.user.entityId });
        showToast({ type: 'success', title: 'Đã gửi phản hồi', message: response.message });
        mountDocuments({ session, renderShell, route });
      } catch (error) {
        if (submitBtn) submitBtn.disabled = false;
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
