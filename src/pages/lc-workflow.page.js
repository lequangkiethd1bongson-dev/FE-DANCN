import { bindDataTableEvents, renderDataTableCard } from '../components/data-table.js';
import { openConfirmModal } from '../components/modal.js';
import { renderFormFields, renderInlineNotice, renderTimeline, formValues, showFieldErrors, escapeColumn } from '../components/page-helpers.js';
import { renderStatusBadge } from '../components/badge.js';
import { showToast } from '../components/toast.js';
import { ACTOR_CODES } from '../constants/actors.js';
import { MOCK_NGAN_HANG_LIEN_QUAN, MOCK_NHAN_VIEN, MOCK_TRANG_THAI } from '../mocks/db.mock.js';
import {
  completeDocumentCheck,
  createDeposit,
  createFee,
  createSupplementRequest,
  decideApproval,
  getApplicationDetail,
  getApplicationHistory,
  getIssuanceReadiness,
  getLetterDraft,
  getOpeningConditions,
  getPaymentRecords,
  issueLetterOfCredit,
  receiveApplication,
  saveCollateralAssessment,
  saveConditionCheck,
  submitProposal,
  updateDeposit,
  updateFee,
  updateDocumentCheck,
  validateAndSaveLetterDraft,
} from '../services/workflow.service.js';
import { listApplications } from '../services/workflow.service.js';
import { escapeHtml, formatCurrency, formatDate, formatDateTime } from '../utils/format.js';
import { iconSvg } from '../utils/icons.js';

const workflowQueueViewState = new Map();

async function mountQueue({ session, renderShell, route }) {
  const isApproval = route.screen === 'approval-list';
  const isProposal = route.screen === 'proposal-list';
  const isSupplement = route.screen === 'supplement-list';
  const isAssessment = route.screen === 'assessment-list';
  const isIssuance = route.screen === 'issuance-list';
  const state = workflowQueueViewState.get(route.path) || { search: '', statusId: isApproval ? 'TT06' : isSupplement ? 'TT04' : isProposal || isAssessment ? 'TT05' : isIssuance ? 'TT07' : 'TT02', page: 1, size: 10, viewMode: 'table' };
  workflowQueueViewState.set(route.path, state);
  const title = isApproval ? 'Danh sách chờ phê duyệt' : isProposal ? 'Hồ sơ cần trình đề xuất' : isSupplement ? 'Hồ sơ yêu cầu bổ sung' : isAssessment ? 'Hồ sơ cần thẩm định điều kiện' : isIssuance ? 'Hồ sơ chờ ký quỹ, phí và phát hành' : 'Hàng đợi tiếp nhận hồ sơ';
  const actorRoute = isApproval ? '/manager/approvals' : isProposal ? '/credit/proposals' : isSupplement ? '/trade-ops/supplements' : isAssessment ? '/credit/appraisal' : isIssuance ? '/trade-ops/issuance' : '/trade-ops/intake';

  const render = async () => {
    renderShell({ breadcrumbs: [{ label: 'Tổng quan', path: actorRoute }, { label: title }], pageTitle: title, pageSubtitle: 'Hồ sơ được lọc theo bước xử lý phù hợp với vai trò.', contentHtml: '<div class="ds-card p-5" role="status">Đang tải hồ sơ…</div>' });
    try {
      const response = await listApplications({
        keyword: state.search,
        statusId: state.statusId,
        page: state.page,
        size: state.size,
        customerId: session.user.actorCode === ACTOR_CODES.CUSTOMER ? session.user.entityId : null,
      });
      state.page = response.meta.page;
      const columns = [
        escapeColumn('requestId', 'Mã hồ sơ', (row) => `<a class="font-mono text-xs font-semibold text-primary" href="#${isApproval ? `/manager/approvals/${encodeURIComponent(row.requestId)}` : isProposal ? `/credit/lc/${encodeURIComponent(row.requestId)}/proposal` : isAssessment ? `/credit/lc/${encodeURIComponent(row.requestId)}/assessment` : `/trade-ops/lc/${encodeURIComponent(row.requestId)}/check`}" translate="no">${escapeHtml(row.requestId)}</a>`),
        escapeColumn('customerName', 'Doanh nghiệp'),
        escapeColumn('beneficiaryName', 'Bên thụ hưởng'),
        escapeColumn('requestedAmount', 'Số tiền', (row) => `<span class="font-mono text-xs">${escapeHtml(formatCurrency(row.requestedAmount, row.currency))}</span>`, 'right'),
        escapeColumn('statusName', 'Trạng thái', (row) => renderStatusBadge(row.statusId, row.statusName)),
        escapeColumn('submittedAt', 'Ngày nộp', (row) => escapeHtml(formatDateTime(row.submittedAt))),
        {
          key: 'actions',
          label: 'Thao tác',
          cardRole: 'action',
          render: (row) => isApproval
            ? `<a class="ds-btn ds-btn-secondary ds-btn-sm" href="#/manager/approvals/${encodeURIComponent(row.requestId)}">Xem xét</a>`
            : isProposal
              ? `<a class="ds-btn ds-btn-secondary ds-btn-sm" href="#/credit/lc/${encodeURIComponent(row.requestId)}/proposal">Lập đề xuất</a>`
              : isAssessment
                ? `<a class="ds-btn ds-btn-secondary ds-btn-sm" href="#/credit/lc/${encodeURIComponent(row.requestId)}/assessment">Thẩm định</a>`
                : isIssuance
                  ? `<a class="ds-btn ds-btn-secondary ds-btn-sm" href="#/trade-ops/lc/${encodeURIComponent(row.requestId)}/payments">Ký quỹ & phí</a><a class="ds-btn ds-btn-primary ds-btn-sm" href="#/trade-ops/lc/${encodeURIComponent(row.requestId)}/issue">Kiểm tra phát hành</a>`
                  : isSupplement
                    ? `<a class="ds-btn ds-btn-secondary ds-btn-sm" href="#/trade-ops/lc/${encodeURIComponent(row.requestId)}/check">Xem yêu cầu</a>`
                    : `<a class="ds-btn ds-btn-secondary ds-btn-sm" href="#/trade-ops/lc/${encodeURIComponent(row.requestId)}/check">Kiểm tra</a><button type="button" class="ds-btn ds-btn-primary ds-btn-sm mt-2" data-receive-id="${escapeHtml(row.requestId)}">Tiếp nhận</button>`,
        },
      ];
      const table = renderDataTableCard({
        idPrefix: 'workflow-queue',
        title: 'Hồ sơ',
        subtitle: `${response.meta.total} hồ sơ phù hợp`,
        searchValue: state.search,
        searchPlaceholder: 'Mã hồ sơ, doanh nghiệp, bên thụ hưởng…',
        statusFilterValue: state.statusId,
        statusOptions: MOCK_TRANG_THAI,
        columns,
        rows: response.data,
        meta: { page: response.meta.page, pageSize: response.meta.size, totalItems: response.meta.total, totalPages: response.meta.totalPages },
        viewMode: state.viewMode,
      });
      renderShell({ breadcrumbs: [{ label: 'Tổng quan', path: actorRoute }, { label: title }], pageTitle: title, pageSubtitle: 'Lọc hồ sơ, mở chi tiết và thực hiện bước xử lý được phân quyền.', contentHtml: table });
      bindDataTableEvents({
        idPrefix: 'workflow-queue',
        onSearch: (value) => { state.search = value; state.page = 1; render(); },
        onStatusChange: (value) => { state.statusId = value; state.page = 1; render(); },
        onPrevPage: () => { state.page = Math.max(1, state.page - 1); render(); },
        onNextPage: () => { state.page += 1; render(); },
        onViewModeChange: (value) => { state.viewMode = value; render(); },
      });
      document.querySelectorAll('[data-receive-id]').forEach((button) => {
        button.addEventListener('click', () => receiveOne(button.dataset.receiveId));
      });
    } catch (error) {
      renderShell({ pageTitle: title, contentHtml: `<div class="ds-card p-5" role="alert">${escapeHtml(error.message)}<button id="workflow-queue-retry" class="ds-btn ds-btn-secondary ds-btn-sm ml-3">Thử lại</button></div>` });
      document.getElementById('workflow-queue-retry')?.addEventListener('click', render);
    }
  };
  const receiveOne = async (requestId) => {
    try {
      const result = await receiveApplication(requestId, session.user.entityId);
      showToast({ type: 'success', title: 'Đã tiếp nhận hồ sơ', message: result.message });
      render();
    } catch (error) {
      showToast({ type: 'error', title: 'Không thể tiếp nhận hồ sơ', message: error.message });
    }
  };
  await render();
}

async function mountDocumentCheck({ session, renderShell, route }) {
  const { requestId } = route;
  const [detailResponse, historyResponse] = await Promise.all([getApplicationDetail(requestId), getApplicationHistory(requestId)]);
  const application = detailResponse.data;
  const documents = application.documents || [];
  const canCheckDocuments = application.statusId === 'TT03';
  renderShell({
    breadcrumbs: [{ label: 'Hàng đợi tiếp nhận', path: '/trade-ops/intake' }, { label: requestId }],
    pageTitle: `Kiểm tra hồ sơ ${requestId}`,
    pageSubtitle: `${application.customerName} • ${application.contractNumber}`,
    pageActionsHtml: `${application.statusId === 'TT02' ? '<button id="receive-before-check" type="button" class="ds-btn ds-btn-primary ds-btn-sm">Tiếp nhận hồ sơ</button>' : ''}<a href="#/trade-ops/lc/${encodeURIComponent(requestId)}/assessment" class="ds-btn ds-btn-secondary ds-btn-sm">Điều kiện mở L/C</a>`,
    contentHtml: `
      <div class="grid grid-cols-1 xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.8fr)] gap-5">
        <div class="space-y-5">
          ${!canCheckDocuments ? renderInlineNotice(application.statusId === 'TT02' ? 'Tiếp nhận hồ sơ trước khi cập nhật kết quả kiểm tra.' : `Hồ sơ đang ở trạng thái ${application.statusName}; thao tác kiểm tra chứng từ chỉ khả dụng ở bước đang kiểm tra.`, 'warning') : ''}
          <section class="ds-card p-5"><h2 class="text-base font-bold text-ink">Thông tin đối chiếu</h2>
            <dl class="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div><dt class="text-xs text-ink-muted">Doanh nghiệp</dt><dd class="mt-1 font-medium">${escapeHtml(application.customerName)}</dd></div>
              <div><dt class="text-xs text-ink-muted">Bên thụ hưởng</dt><dd class="mt-1 font-medium">${escapeHtml(application.beneficiaryName)}</dd></div>
              <div><dt class="text-xs text-ink-muted">Hợp đồng</dt><dd class="mt-1 font-medium">${escapeHtml(application.contractNumber)}</dd></div>
              <div><dt class="text-xs text-ink-muted">Hàng hóa</dt><dd class="mt-1 font-medium">${escapeHtml(application.goodsDescription)}</dd></div>
              <div><dt class="text-xs text-ink-muted">Số tiền đề nghị</dt><dd class="mt-1 font-medium">${escapeHtml(formatCurrency(application.requestedAmount, application.currency))}</dd></div>
              <div><dt class="text-xs text-ink-muted">Trạng thái</dt><dd class="mt-1">${renderStatusBadge(application.statusId, application.statusName)}</dd></div>
            </dl>
          </section>
          <section class="ds-card p-5">
            <h2 class="text-base font-bold text-ink">Kiểm tra từng chứng từ</h2>
            <div class="mt-4 space-y-3">
              ${documents.length ? documents.map((document) => `
                <form class="document-check-form rounded-lg border border-line p-4" data-document-id="${escapeHtml(document.maChungTu)}">
                  <div class="flex flex-wrap justify-between gap-2"><h3 class="text-sm font-semibold text-ink">${escapeHtml(document.tenChungTu)}</h3><span class="font-mono text-xs text-ink-muted">${escapeHtml(document.tenFile)}</span></div>
                  <div class="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label><span class="ds-label">Kết quả</span><select name="checkStatus" class="ds-select" required><option value="HOP_LE" ${document.trangThaiKiemTra === 'HOP_LE' ? 'selected' : ''}>Hợp lệ</option><option value="KHONG_HOP_LE" ${document.trangThaiKiemTra === 'KHONG_HOP_LE' ? 'selected' : ''}>Không hợp lệ</option></select></label>
                    <label><span class="ds-label">Nội dung kiểm tra</span><input name="checkResult" class="ds-input" value="${escapeHtml(document.ketQuaKiemTra || '')}" required /></label>
                    <label class="sm:col-span-2"><span class="ds-label">Ghi chú</span><textarea name="note" class="ds-textarea">${escapeHtml(document.ghiChu || '')}</textarea></label>
                  </div>
                  <div class="mt-3 flex justify-end"><button type="submit" class="ds-btn ds-btn-secondary ds-btn-sm">Lưu kết quả</button></div>
                </form>`).join('') : renderInlineNotice('Chưa có chứng từ để kiểm tra.', 'warning')}
            </div>
          </section>
          <section class="ds-card p-5">
            <h2 class="text-base font-bold text-ink">Yêu cầu bổ sung</h2>
            <form id="supplement-request-form" class="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4" novalidate>
              <label class="sm:col-span-2"><span class="ds-label">Nội dung yêu cầu *</span><textarea class="ds-textarea" name="content" required minlength="10"></textarea></label>
              <label><span class="ds-label">Hạn phản hồi *</span><input class="ds-input" name="dueDate" type="date" required min="${new Date().toISOString().slice(0, 10)}" /></label>
              <div class="flex items-end justify-end"><button class="ds-btn ds-btn-secondary" type="submit">Gửi yêu cầu bổ sung</button></div>
            </form>
          </section>
          <section class="ds-card p-5">
            <h2 class="text-base font-bold text-ink">Hoàn tất kiểm tra</h2>
            <p class="mt-1 text-xs text-ink-muted">Chỉ hoàn tất khi chứng từ bắt buộc đã có và tất cả chứng từ đều đạt.</p>
            <form id="complete-check-form" class="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label><span class="ds-label">Kết luận *</span><select class="ds-select" name="conclusion" required><option value="">Chọn kết luận</option><option value="HOP_LE">Hồ sơ hợp lệ</option></select></label>
              <label><span class="ds-label">Ghi chú</span><input class="ds-input" name="note" /></label>
              <div class="sm:col-span-2 flex justify-end"><button type="submit" class="ds-btn ds-btn-primary">Hoàn tất kiểm tra</button></div>
            </form>
          </section>
        </div>
        <aside class="ds-card p-5 h-fit"><h2 class="text-base font-bold text-ink mb-4">Lịch sử xử lý</h2>${renderTimeline(historyResponse.data)}</aside>
      </div>
    `,
  });
  document.getElementById('receive-before-check')?.addEventListener('click', async () => {
    try {
      const result = await receiveApplication(requestId, session.user.entityId);
      showToast({ type: 'success', title: 'Đã tiếp nhận hồ sơ', message: result.message });
      await mountDocumentCheck({ session, renderShell, route });
    } catch (error) {
      showToast({ type: 'error', title: 'Không thể tiếp nhận hồ sơ', message: error.message });
    }
  });
  document.querySelectorAll('.document-check-form').forEach((form) => form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = formValues(form);
    try {
      const result = await updateDocumentCheck(form.dataset.documentId, data, { employeeId: session.user.entityId });
      showToast({ type: 'success', title: 'Đã lưu kết quả kiểm tra', message: result.message });
    } catch (error) {
      showToast({ type: 'error', title: 'Không thể lưu kết quả', message: error.message });
    }
  }));
  document.getElementById('supplement-request-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      const result = await createSupplementRequest(requestId, formValues(event.currentTarget), { employeeId: session.user.entityId });
      showToast({ type: 'success', title: 'Đã gửi yêu cầu bổ sung', message: result.message });
      await mountDocumentCheck({ session, renderShell, route });
    } catch (error) {
      showFieldErrors(event.currentTarget, error.payload?.error?.details || []);
      showToast({ type: 'error', title: 'Không thể tạo yêu cầu', message: error.message });
    }
  });
  document.getElementById('complete-check-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      const result = await completeDocumentCheck(requestId, formValues(event.currentTarget), { employeeId: session.user.entityId });
      showToast({ type: 'success', title: 'Đã hoàn tất kiểm tra', message: result.message });
      window.location.hash = `#/trade-ops/lc/${encodeURIComponent(requestId)}/assessment`;
    } catch (error) {
      showToast({ type: 'error', title: 'Chưa thể hoàn tất kiểm tra', message: error.message });
    }
  });
}

async function mountAssessment({ session, renderShell, route }) {
  const response = await getOpeningConditions(route.requestId);
  const { application, creditLimit, conditionCheck, collateralAssessment, collateralRequired } = response.data;
  const isCredit = session.user.actorCode === ACTOR_CODES.CREDIT;
  renderShell({
    breadcrumbs: [{ label: 'Hồ sơ cần thẩm định', path: isCredit ? '/credit/appraisal' : '/trade-ops/intake' }, { label: route.requestId }],
    pageTitle: 'Thẩm định điều kiện mở L/C',
    pageSubtitle: `${route.requestId} • ${application.customerName}`,
    contentHtml: `
      <div class="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.8fr)] gap-5">
        <div class="space-y-5">
          <section class="ds-card p-5">
            <h2 class="text-base font-bold text-ink">Hạn mức và điều kiện đề nghị</h2>
            <dl class="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div><dt class="text-xs text-ink-muted">Số tiền L/C</dt><dd class="mt-1 font-semibold">${escapeHtml(formatCurrency(application.requestedAmount, application.currency))}</dd></div>
              <div><dt class="text-xs text-ink-muted">Tỷ lệ ký quỹ đề nghị</dt><dd class="mt-1 font-semibold">${escapeHtml(application.requestedDepositRate)}%</dd></div>
              <div><dt class="text-xs text-ink-muted">Hạn mức</dt><dd class="mt-1 font-semibold">${escapeHtml(creditLimit?.maHanMuc || 'Chưa gắn hạn mức')}</dd></div>
              <div><dt class="text-xs text-ink-muted">Điều kiện ký quỹ</dt><dd class="mt-1 font-semibold">${escapeHtml(creditLimit?.dieuKienKyQuy || 'Chưa có dữ liệu')}</dd></div>
            </dl>
            ${renderInlineNotice(collateralRequired ? 'Tỷ lệ ký quỹ dưới 100%: bắt buộc ghi nhận thẩm định tài sản bảo đảm trước khi trình duyệt.' : 'Tỷ lệ ký quỹ 100%: bỏ qua thẩm định tài sản bảo đảm theo quy tắc đặc tả.', collateralRequired ? 'warning' : 'info')}
          </section>
          ${isCredit && collateralRequired ? `
            <section class="ds-card p-5">
              <h2 class="text-base font-bold text-ink">Thẩm định tài sản bảo đảm</h2>
              ${collateralAssessment ? renderInlineNotice(`Đã ghi nhận: ${collateralAssessment.conclusion}. ${collateralAssessment.assessmentNote}`, 'success') : ''}
              <form id="collateral-form" class="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4" novalidate>
                <label><span class="ds-label">Kết luận *</span><select class="ds-select" name="conclusion" required><option value="">Chọn kết luận</option><option value="DAP_UNG">Đáp ứng</option><option value="KHONG_DAP_UNG">Không đáp ứng</option></select></label>
                <label><span class="ds-label">Thời điểm thẩm định</span><input class="ds-input" name="assessedAt" type="datetime-local" /></label>
                <label class="sm:col-span-2"><span class="ds-label">Ý kiến thẩm định *</span><textarea class="ds-textarea" name="assessmentNote" required minlength="5"></textarea></label>
                <div class="sm:col-span-2 flex justify-end"><button class="ds-btn ds-btn-primary" type="submit">Ghi nhận thẩm định</button></div>
              </form>
            </section>` : ''}
          ${!isCredit ? `
            <section class="ds-card p-5">
              <h2 class="text-base font-bold text-ink">Kiểm tra điều kiện</h2>
              ${conditionCheck ? renderInlineNotice(`Đã ghi nhận kết luận: ${conditionCheck.conclusion}.`, conditionCheck.conclusion === 'DAP_UNG' ? 'success' : 'error') : ''}
              <form id="condition-form" class="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4" novalidate>
                ${renderFormFields([
                  { name: 'creditLimitCheck', label: 'Đánh giá hạn mức', type: 'textarea', required: true },
                  { name: 'depositRatioCheck', label: 'Đánh giá tỷ lệ ký quỹ', type: 'textarea', required: true },
                  { name: 'lcConditionsCheck', label: 'Điều kiện mở L/C', type: 'textarea', required: true },
                  { name: 'conclusion', label: 'Kết luận', type: 'select', required: true, options: ['DAP_UNG', 'KHONG_DAP_UNG'] },
                  { name: 'note', label: 'Ghi chú', type: 'textarea', className: 'sm:col-span-2' },
                ], conditionCheck || {}, {}, { prefix: 'condition-form' })}
                <div class="sm:col-span-2 flex justify-end"><button class="ds-btn ds-btn-primary" type="submit">Lưu kết quả thẩm định</button></div>
              </form>
            </section>` : ''}
          ${collateralRequired && !isCredit && (!collateralAssessment || collateralAssessment.conclusion !== 'DAP_UNG') ? renderInlineNotice('Chưa có kết luận tài sản bảo đảm đáp ứng từ Tín dụng; chưa thể trình duyệt.', 'warning') : ''}
          ${conditionCheck?.conclusion === 'DAP_UNG' && (!collateralRequired || collateralAssessment?.conclusion === 'DAP_UNG') ? `<a href="#/credit/lc/${encodeURIComponent(route.requestId)}/proposal" class="ds-btn ds-btn-primary">${iconSvg('document', 'w-4 h-4')}Chuyển sang lập đề xuất</a>` : ''}
        </div>
        <aside class="ds-card p-5 h-fit">
          <h2 class="text-base font-bold text-ink">Tóm tắt hồ sơ</h2>
          <div class="mt-4 space-y-3 text-sm">
            <p><span class="text-ink-muted">Bên thụ hưởng:</span> ${escapeHtml(application.beneficiaryName)}</p>
            <p><span class="text-ink-muted">Loại L/C:</span> ${escapeHtml(application.lcTypeName)}</p>
            <p><span class="text-ink-muted">Trạng thái:</span> ${renderStatusBadge(application.statusId, application.statusName)}</p>
            <p><span class="text-ink-muted">Điều kiện kết quả:</span> ${conditionCheck ? escapeHtml(conditionCheck.conclusion) : 'Chưa ghi nhận'}</p>
            <p><span class="text-ink-muted">Tài sản bảo đảm:</span> ${collateralRequired ? collateralAssessment ? escapeHtml(collateralAssessment.conclusion) : 'Chờ thẩm định' : 'Không áp dụng (100%)'}</p>
          </div>
          ${renderInlineNotice('Kết quả kiểm tra điều kiện và tài sản bảo đảm chỉ lưu trong phiên mock; cách lưu Backend cần xác nhận.', 'warning')}
        </aside>
      </div>
    `,
  });
  document.getElementById('collateral-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = formValues(form);
    if (data.assessedAt) data.assessedAt = new Date(data.assessedAt).toISOString();
    try {
      const result = await saveCollateralAssessment(route.requestId, data, { employeeId: session.user.entityId });
      showToast({ type: 'success', title: 'Đã ghi nhận thẩm định', message: result.message });
      await mountAssessment({ session, renderShell, route });
    } catch (error) {
      showFieldErrors(form, error.payload?.error?.details || []);
      showToast({ type: 'error', title: 'Không thể ghi nhận', message: error.message });
    }
  });
  document.getElementById('condition-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      const result = await saveConditionCheck(route.requestId, formValues(event.currentTarget), { employeeId: session.user.entityId });
      showToast({ type: 'success', title: 'Đã lưu thẩm định điều kiện', message: result.message });
      await mountAssessment({ session, renderShell, route });
    } catch (error) {
      showFieldErrors(event.currentTarget, error.payload?.error?.details || []);
      showToast({ type: 'error', title: 'Không thể lưu kết quả', message: error.message });
    }
  });
}

async function mountProposal({ session, renderShell, route }) {
  const [detail, history] = await Promise.all([getApplicationDetail(route.requestId), getApplicationHistory(route.requestId)]);
  const application = detail.data;
  renderShell({
    breadcrumbs: [{ label: 'Hồ sơ cần trình', path: '/credit/proposals' }, { label: route.requestId }],
    pageTitle: 'Lập đề xuất mở L/C',
    pageSubtitle: `${application.customerName} • ${application.contractNumber}`,
    contentHtml: `
      <div class="grid grid-cols-1 xl:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.7fr)] gap-5">
        <section class="ds-card p-5">
          <h2 class="text-base font-bold text-ink">Tóm tắt đề xuất</h2>
          <dl class="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div><dt class="text-xs text-ink-muted">Bên thụ hưởng</dt><dd class="mt-1 font-medium">${escapeHtml(application.beneficiaryName)}</dd></div>
            <div><dt class="text-xs text-ink-muted">Loại L/C</dt><dd class="mt-1 font-medium">${escapeHtml(application.lcTypeName)}</dd></div>
            <div><dt class="text-xs text-ink-muted">Số tiền</dt><dd class="mt-1 font-medium">${escapeHtml(formatCurrency(application.requestedAmount, application.currency))}</dd></div>
            <div><dt class="text-xs text-ink-muted">Ký quỹ đề nghị</dt><dd class="mt-1 font-medium">${escapeHtml(application.requestedDepositRate)}%</dd></div>
            <div><dt class="text-xs text-ink-muted">Trạng thái</dt><dd class="mt-1">${renderStatusBadge(application.statusId, application.statusName)}</dd></div>
            <div><dt class="text-xs text-ink-muted">Phê duyệt mới nhất</dt><dd class="mt-1 font-medium">${escapeHtml(application.latestApproval?.ketQua || 'Chưa trình')}</dd></div>
          </dl>
          <form id="proposal-form" class="mt-6" novalidate>
            <label><span class="ds-label">Ý kiến đề xuất *</span><textarea name="opinion" class="ds-textarea" minlength="10" required></textarea></label>
            <div class="mt-4 flex justify-end"><button type="submit" class="ds-btn ds-btn-primary">Trình cấp quản lý phê duyệt</button></div>
          </form>
        </section>
        <aside class="ds-card p-5"><h2 class="text-base font-bold text-ink mb-4">Lịch sử</h2>${renderTimeline(history.data)}</aside>
      </div>
    `,
  });
  document.getElementById('proposal-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    try {
      const result = await submitProposal(route.requestId, formValues(form), { employeeId: session.user.entityId });
      showToast({ type: 'success', title: 'Đã trình phê duyệt', message: result.message });
      window.location.hash = `#/manager/approvals/${encodeURIComponent(route.requestId)}`;
    } catch (error) {
      showFieldErrors(form, error.payload?.error?.details || []);
      showToast({ type: 'error', title: 'Chưa thể trình duyệt', message: error.message });
    }
  });
}

async function mountApproval({ session, renderShell, route }) {
  const [detail, history] = await Promise.all([getApplicationDetail(route.requestId), getApplicationHistory(route.requestId)]);
  const application = detail.data;
  const latest = application.latestApproval;
  renderShell({
    breadcrumbs: [{ label: 'Danh sách chờ phê duyệt', path: '/manager/approvals' }, { label: route.requestId }],
    pageTitle: `Phê duyệt hồ sơ ${route.requestId}`,
    pageSubtitle: `${application.customerName} • ${application.contractNumber}`,
    contentHtml: `
      <div class="grid grid-cols-1 xl:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.7fr)] gap-5">
        <div class="space-y-5">
          <section class="ds-card p-5">
            <h2 class="text-base font-bold text-ink">Thông tin xem xét</h2>
            <dl class="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div><dt class="text-xs text-ink-muted">Doanh nghiệp</dt><dd class="mt-1 font-medium">${escapeHtml(application.customerName)}</dd></div>
              <div><dt class="text-xs text-ink-muted">Bên thụ hưởng</dt><dd class="mt-1 font-medium">${escapeHtml(application.beneficiaryName)}</dd></div>
              <div><dt class="text-xs text-ink-muted">Loại L/C</dt><dd class="mt-1 font-medium">${escapeHtml(application.lcTypeName)}</dd></div>
              <div><dt class="text-xs text-ink-muted">Số tiền</dt><dd class="mt-1 font-medium">${escapeHtml(formatCurrency(application.requestedAmount, application.currency))}</dd></div>
              <div><dt class="text-xs text-ink-muted">Ký quỹ</dt><dd class="mt-1 font-medium">${escapeHtml(application.requestedDepositRate)}%</dd></div>
              <div><dt class="text-xs text-ink-muted">Trạng thái</dt><dd class="mt-1">${renderStatusBadge(application.statusId, application.statusName)}</dd></div>
            </dl>
            <h3 class="mt-5 text-sm font-semibold text-ink">Đề xuất nhân viên</h3>
            <p class="mt-2 text-sm text-ink-secondary">${escapeHtml(latest?.yKien || 'Chưa có ý kiến đề xuất.')}</p>
            ${latest ? renderInlineNotice(`Lần trình ${latest.lanPheDuyet} • ${latest.capPheDuyet}`, 'info') : ''}
          </section>
          <section class="ds-card p-5">
            <h2 class="text-base font-bold text-ink">Quyết định</h2>
            <form id="approval-form" class="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4" novalidate>
              <label><span class="ds-label">Quyết định *</span><select class="ds-select" name="decision" required><option value="">Chọn quyết định</option><option value="approve">Phê duyệt</option><option value="reject">Từ chối</option></select></label>
              <label class="sm:col-span-2"><span class="ds-label">Ý kiến *</span><textarea class="ds-textarea" name="opinion" required minlength="5"></textarea></label>
              <label class="sm:col-span-2"><span class="ds-label">Lý do từ chối (bắt buộc nếu từ chối)</span><textarea class="ds-textarea" name="rejectionReason"></textarea></label>
              <div class="sm:col-span-2 flex justify-end"><button class="ds-btn ds-btn-primary" type="submit">Ghi nhận quyết định</button></div>
            </form>
          </section>
        </div>
        <aside class="ds-card p-5 h-fit"><h2 class="text-base font-bold text-ink mb-4">Lịch sử xử lý</h2>${renderTimeline(history.data)}</aside>
      </div>
    `,
  });
  document.getElementById('approval-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = formValues(form);
    if (values.decision === 'reject') {
      openConfirmModal({
        title: 'Xác nhận từ chối hồ sơ',
        description: 'Hồ sơ sẽ được chuyển sang trạng thái từ chối. Hãy xác nhận lý do và ý kiến trước khi tiếp tục.',
        confirmLabel: 'Từ chối hồ sơ',
        variant: 'danger',
        onConfirm: () => saveDecision(form, values),
      });
    } else {
      openConfirmModal({
        title: 'Xác nhận phê duyệt hồ sơ',
        description: 'Quyết định được ghi vào lịch sử xử lý mock.',
        confirmLabel: 'Phê duyệt',
        onConfirm: () => saveDecision(form, values),
      });
    }
  });
  async function saveDecision(form, values) {
    try {
      const result = await decideApproval(route.requestId, values, { employeeId: session.user.entityId });
      showToast({ type: 'success', title: values.decision === 'approve' ? 'Đã phê duyệt' : 'Đã từ chối', message: result.message });
      await mountApproval({ session, renderShell, route });
    } catch (error) {
      showFieldErrors(form, error.payload?.error?.details || []);
      showToast({ type: 'error', title: 'Không thể ghi nhận quyết định', message: error.message });
    }
  }
}

async function mountPayments({ session, renderShell, route }) {
  const [detail, records] = await Promise.all([getApplicationDetail(route.requestId), getPaymentRecords(route.requestId)]);
  const application = detail.data;
  const deposits = records.data.deposits;
  const fees = records.data.fees;
  renderShell({
    breadcrumbs: [{ label: 'Phát hành L/C', path: '/trade-ops/issuance' }, { label: route.requestId }],
    pageTitle: 'Ký quỹ và phí mở L/C',
    pageSubtitle: `${route.requestId} • ${application.customerName}`,
    contentHtml: `
      <div class="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <section class="ds-card p-5">
          <h2 class="text-base font-bold text-ink">Điều kiện ký quỹ</h2>
          <p class="mt-2 text-sm text-ink-secondary">Tỷ lệ đề nghị: <strong>${escapeHtml(application.requestedDepositRate)}%</strong> — số tiền hồ sơ: <strong>${escapeHtml(formatCurrency(application.requestedAmount, application.currency))}</strong></p>
          <p class="mt-1 text-xs text-ink-muted">Mock không chuyển tiền; việc nhập ngày nộp chỉ ghi nhận trạng thái mô phỏng.</p>
          <form id="deposit-form" class="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label><span class="ds-label">Số tiền *</span><input class="ds-input" type="number" step="0.01" min="0.01" name="amount" required /></label>
            <label><span class="ds-label">Loại tiền *</span><select name="currency" class="ds-select" required><option value="${escapeHtml(application.currency)}">${escapeHtml(application.currency)}</option></select></label>
            <label><span class="ds-label">Tỷ lệ ký quỹ (%)</span><input class="ds-input" name="depositRatio" type="number" min="0" max="100" step="0.01" value="${escapeHtml(application.requestedDepositRate)}" /></label>
            <label><span class="ds-label">Ngày nộp (để trống nếu chờ thu)</span><input class="ds-input" name="paidAt" type="date" /></label>
            <label class="sm:col-span-2"><span class="ds-label">Phương thức nộp *</span><input class="ds-input" name="paymentMethod" required /></label>
            <label class="sm:col-span-2"><span class="ds-label">Ghi chú</span><textarea class="ds-textarea" name="note"></textarea></label>
            <div class="sm:col-span-2 flex justify-end"><button class="ds-btn ds-btn-primary" type="submit">Ghi nhận ký quỹ</button></div>
          </form>
        </section>
        <section class="ds-card p-5">
          <h2 class="text-base font-bold text-ink">Ghi nhận phí</h2>
          <form id="fee-form" class="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label><span class="ds-label">Loại phí *</span><input class="ds-input" name="feeType" required /></label>
            <label><span class="ds-label">Số tiền *</span><input class="ds-input" type="number" min="0.01" step="0.01" name="amount" required /></label>
            <label><span class="ds-label">Loại tiền *</span><select name="currency" class="ds-select" required><option value="${escapeHtml(application.currency)}">${escapeHtml(application.currency)}</option></select></label>
            <label><span class="ds-label">Ngày thu (để trống nếu chưa thu)</span><input class="ds-input" name="collectedAt" type="date" /></label>
            <label class="sm:col-span-2"><span class="ds-label">Ghi chú</span><textarea class="ds-textarea" name="note"></textarea></label>
            <div class="sm:col-span-2 flex justify-end"><button class="ds-btn ds-btn-secondary" type="submit">Ghi nhận phí</button></div>
          </form>
        </section>
        <section class="ds-card p-5">
          <h2 class="text-base font-bold text-ink mb-3">Các khoản ký quỹ</h2>
          ${deposits.length ? `<div class="overflow-x-auto"><table class="ds-table"><thead><tr><th>Mã</th><th>Số tiền</th><th>Ngày nộp</th><th>Trạng thái</th><th>Phương thức</th><th>Thao tác</th></tr></thead><tbody>${deposits.map((item) => `<tr><td>${escapeHtml(item.maKyQuy)}</td><td>${escapeHtml(formatCurrency(item.soTienKyQuy, item.loaiTien))}</td><td>${escapeHtml(formatDate(item.ngayNop))}</td><td>${escapeHtml(item.trangThai)}</td><td>${escapeHtml(item.phuongThucNop)}</td><td>${item.trangThai !== 'DA_THU' ? `<button type="button" class="ds-btn ds-btn-secondary ds-btn-sm" data-collect-deposit="${escapeHtml(item.maKyQuy)}">Ghi nhận đã thu</button>` : '—'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="text-sm text-ink-muted">Chưa ghi nhận khoản ký quỹ.</p>'}
        </section>
        <section class="ds-card p-5">
          <h2 class="text-base font-bold text-ink mb-3">Các khoản phí</h2>
          ${fees.length ? `<div class="overflow-x-auto"><table class="ds-table"><thead><tr><th>Mã</th><th>Loại phí</th><th>Số tiền</th><th>Ngày thu</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>${fees.map((item) => `<tr><td>${escapeHtml(item.maPhi)}</td><td>${escapeHtml(item.loaiPhi)}</td><td>${escapeHtml(formatCurrency(item.soTien, item.loaiTien))}</td><td>${escapeHtml(formatDate(item.ngayThu))}</td><td>${escapeHtml(item.trangThaiThu)}</td><td>${item.trangThaiThu !== 'DA_THU' ? `<button type="button" class="ds-btn ds-btn-secondary ds-btn-sm" data-collect-fee="${escapeHtml(item.maPhi)}">Ghi nhận đã thu</button>` : '—'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="text-sm text-ink-muted">Chưa ghi nhận khoản phí.</p>'}
        </section>
      </div>
    `,
  });
  document.getElementById('deposit-form')?.addEventListener('submit', (event) => submitPayment(event, createDeposit, 'Đã ghi nhận ký quỹ'));
  document.getElementById('fee-form')?.addEventListener('submit', (event) => submitPayment(event, createFee, 'Đã ghi nhận phí'));
  document.querySelectorAll('[data-collect-deposit], [data-collect-fee]').forEach((button) => {
    button.addEventListener('click', () => {
      const isDeposit = Boolean(button.dataset.collectDeposit);
      openConfirmModal({
        title: `Ghi nhận đã thu ${isDeposit ? 'ký quỹ' : 'phí'}?`,
        description: 'Đây là thao tác ghi nhận trong dữ liệu mock; không chuyển hoặc thu tiền thật.',
        confirmLabel: 'Ghi nhận',
        onConfirm: async () => {
          try {
            const paidAt = new Date().toISOString();
            const result = isDeposit
              ? await updateDeposit(button.dataset.collectDeposit, { status: 'DA_THU', paidAt })
              : await updateFee(button.dataset.collectFee, { status: 'DA_THU', collectedAt: paidAt });
            showToast({ type: 'success', title: 'Đã cập nhật trạng thái thu', message: result.message });
            await mountPayments({ session, renderShell, route });
          } catch (error) {
            showToast({ type: 'error', title: 'Không thể cập nhật khoản thu', message: error.message });
          }
        },
      });
    });
  });
  async function submitPayment(event, service, successTitle) {
    event.preventDefault();
    const form = event.currentTarget;
    try {
      const result = await service(route.requestId, formValues(form));
      showToast({ type: 'success', title: successTitle, message: result.message });
      await mountPayments({ session, renderShell, route });
    } catch (error) {
      showFieldErrors(form, error.payload?.error?.details || []);
      showToast({ type: 'error', title: 'Không thể ghi nhận giao dịch', message: error.message });
    }
  }
}

const draftFields = [
  ['quyTacApDung', 'Quy tắc áp dụng'], ['ngayPhatHanh', 'Ngày phát hành', 'date'], ['ngayHetHan', 'Ngày hết hạn', 'date'], ['noiHetHan', 'Nơi hết hạn'],
  ['dungSaiSoTien', 'Dung sai số tiền'], ['gioiHanTienToiDa', 'Giới hạn tiền tối đa'], ['soTienBoSung', 'Số tiền bổ sung'],
  ['dieuKhoanThanhToan', 'Điều khoản thanh toán', 'textarea'], ['nguoiBiKyPhat', 'Người bị ký phát'],
  ['chiTietThanhToanHonHop', 'Chi tiết thanh toán hỗn hợp', 'textarea'], ['chiTietTraCham', 'Chi tiết trả chậm', 'textarea'],
  ['diaDiemNhanHang', 'Địa điểm nhận hàng'], ['cangXepHang', 'Cảng xếp hàng'], ['cangDoHang', 'Cảng dỡ hàng'], ['diaDiemGiaoHang', 'Địa điểm giao hàng'],
  ['ngayGiaoHangMuonNhat', 'Ngày giao hàng muộn nhất', 'date'], ['thoiHanGiaoHang', 'Thời hạn giao hàng'],
  ['moTaHangHoa', 'Mô tả hàng hóa', 'textarea'], ['chungTuYeuCau', 'Chứng từ yêu cầu', 'textarea'],
  ['dieuKienBoSungKhac', 'Điều kiện bổ sung khác', 'textarea'], ['thoiHanXuatTrinh', 'Thời hạn xuất trình'],
  ['phanBoChiPhi', 'Phân bổ chi phí', 'textarea'], ['huongDanNganHang', 'Hướng dẫn ngân hàng', 'textarea'],
  ['thongTinGuiNhan', 'Thông tin gửi nhận', 'textarea'], ['ghiChu', 'Ghi chú', 'textarea'],
];

async function mountLetterDraft({ renderShell, route }) {
  const draft = getLetterDraft(route.requestId);
  const fields = draftFields.map(([name, label, type]) => ({ name, label, type: type || 'text', required: ['quyTacApDung', 'ngayHetHan', 'noiHetHan', 'dieuKhoanThanhToan', 'moTaHangHoa', 'chungTuYeuCau'].includes(name), className: type === 'textarea' ? 'md:col-span-2' : '' }));
  let participatingBanks = draft.participatingBanks?.length ? draft.participatingBanks.map((bank) => ({ ...bank })) : [{}];
  const renderBanks = () => participatingBanks.map((bank, index) => `
    <article class="participating-bank-row rounded-lg border border-line p-4" data-bank-index="${index}">
      <div class="flex items-center justify-between gap-3"><h3 class="text-sm font-semibold text-ink">Ngân hàng tham gia ${index + 1}</h3>${participatingBanks.length > 1 ? `<button type="button" class="ds-btn ds-btn-ghost ds-btn-sm" data-remove-bank="${index}">Xóa</button>` : ''}</div>
      <div class="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <label><span class="ds-label">Ngân hàng *</span><select class="ds-select" name="bankId" required><option value="">Chọn ngân hàng</option>${MOCK_NGAN_HANG_LIEN_QUAN.map((item) => `<option value="${escapeHtml(item.maNganHang)}" ${bank.bankId === item.maNganHang ? 'selected' : ''}>${escapeHtml(item.tenNganHang)} (${escapeHtml(item.maSWIFT)})</option>`).join('')}</select></label>
        <label><span class="ds-label">Vai trò ngân hàng *</span><input class="ds-input" name="bankRole" value="${escapeHtml(bank.bankRole || '')}" required /></label>
        <label><span class="ds-label">Phương thức thực hiện *</span><input class="ds-input" name="executionMethod" value="${escapeHtml(bank.executionMethod || '')}" required /></label>
      </div>
    </article>`).join('');
  const readBanks = () => Array.from(document.querySelectorAll('.participating-bank-row')).map((row) => ({
    bankId: row.querySelector('[name="bankId"]').value,
    bankRole: row.querySelector('[name="bankRole"]').value.trim(),
    executionMethod: row.querySelector('[name="executionMethod"]').value.trim(),
  }));
  renderShell({
    breadcrumbs: [{ label: 'Ký quỹ & Phí', path: `/trade-ops/lc/${route.requestId}/payments` }, { label: 'Soạn nội dung L/C' }],
    pageTitle: 'Soạn nội dung thư tín dụng',
    pageSubtitle: `Hồ sơ ${route.requestId} • Bản nháp trong phiên mock, chưa lưu Backend.`,
    contentHtml: `
      ${renderInlineNotice('THUTINDUNG chưa có trạng thái nháp trong lược đồ. Nội dung dưới đây chỉ được lưu trong bộ nhớ của phiên Mock Service; chưa tạo bản ghi phát hành.', 'warning')}
      <section class="ds-card p-5 sm:p-6">
        <dl class="mb-5 grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-lg bg-surface-subtle p-4 text-sm">
          <div><dt class="text-xs text-ink-muted">Số L/C</dt><dd class="mt-1 font-mono font-semibold">${escapeHtml(draft.soLC || 'Sinh khi phát hành mock')}</dd></div>
          <div><dt class="text-xs text-ink-muted">Số tiền</dt><dd class="mt-1 font-semibold">${escapeHtml(formatCurrency(draft.soTien, draft.loaiTien))}</dd></div>
          <div><dt class="text-xs text-ink-muted">Loại tiền</dt><dd class="mt-1 font-semibold">${escapeHtml(draft.loaiTien || '—')}</dd></div>
        </dl>
        <form id="letter-draft-form" novalidate>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            ${renderFormFields(fields, draft, {}, { prefix: 'letter-draft-form' })}
            <label class="flex items-center gap-2 mt-6"><input name="choPhepGiaoHangTungPhan" type="checkbox" ${draft.choPhepGiaoHangTungPhan ? 'checked' : ''} /><span class="text-sm">Cho phép giao hàng từng phần</span></label>
            <label class="flex items-center gap-2 mt-6"><input name="choPhepChuyenTai" type="checkbox" ${draft.choPhepChuyenTai ? 'checked' : ''} /><span class="text-sm">Cho phép chuyển tải</span></label>
          </div>
          <div class="mt-5">
            <div class="flex flex-wrap items-center justify-between gap-3"><h2 class="text-base font-bold text-ink">Ngân hàng tham gia</h2><button type="button" id="add-participating-bank" class="ds-btn ds-btn-secondary ds-btn-sm">Thêm ngân hàng</button></div>
            <div id="participating-bank-list" class="mt-3 space-y-3">${renderBanks()}</div>
          </div>
          <div class="mt-5 flex flex-wrap justify-end gap-2"><button type="submit" class="ds-btn ds-btn-primary">Kiểm tra nội dung L/C</button><button type="button" class="ds-btn ds-btn-secondary" id="letter-preview">Xem trước</button></div>
        </form>
      </section>
      <section id="letter-preview-panel" class="ds-card p-5 hidden" aria-live="polite"></section>
    `,
  });
  const form = document.getElementById('letter-draft-form');
  document.getElementById('add-participating-bank')?.addEventListener('click', () => {
    participatingBanks = readBanks();
    participatingBanks.push({});
    document.getElementById('participating-bank-list').innerHTML = renderBanks();
  });
  document.getElementById('participating-bank-list')?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove-bank]');
    if (!button) return;
    participatingBanks = readBanks();
    participatingBanks.splice(Number(button.dataset.removeBank), 1);
    if (!participatingBanks.length) participatingBanks.push({});
    document.getElementById('participating-bank-list').innerHTML = renderBanks();
  });
  document.getElementById('letter-preview')?.addEventListener('click', () => {
    const values = formValues(form);
    const preview = document.getElementById('letter-preview-panel');
    const fieldsHtml = draftFields.map(([key, label]) => `<div><dt class="text-xs text-ink-muted">${escapeHtml(label)}</dt><dd class="mt-1 text-sm text-ink">${escapeHtml(values[key] || '—')}</dd></div>`).join('');
    const banksHtml = readBanks().filter((bank) => bank.bankId).map((bank) => `<li>${escapeHtml(MOCK_NGAN_HANG_LIEN_QUAN.find((item) => item.maNganHang === bank.bankId)?.tenNganHang || bank.bankId)} — ${escapeHtml(bank.bankRole)} — ${escapeHtml(bank.executionMethod)}</li>`).join('');
    preview.innerHTML = `<h2 class="text-base font-bold text-ink">Bản xem trước theo trường</h2><dl class="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">${fieldsHtml}</dl><h3 class="mt-5 text-sm font-semibold">Ngân hàng tham gia</h3><ul class="mt-2 list-disc pl-5 text-sm">${banksHtml || '<li>Chưa chọn ngân hàng</li>'}</ul>`;
    preview.classList.remove('hidden');
  });
  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const values = formValues(form);
    const payload = {
      ...values,
      participatingBanks: readBanks().filter((bank) => bank.bankId),
    };
    try {
      const result = await validateAndSaveLetterDraft(route.requestId, payload);
      showToast({ type: 'success', title: 'Nội dung L/C hợp lệ', message: result.message });
      window.location.hash = `#/trade-ops/lc/${encodeURIComponent(route.requestId)}/issue`;
    } catch (error) {
      showFieldErrors(form, error.payload?.error?.details || []);
      showToast({ type: 'error', title: 'Cần hoàn thiện nội dung L/C', message: error.message });
    }
  });
}

async function mountIssuance({ session, renderShell, route }) {
  const [readiness, detail] = await Promise.all([getIssuanceReadiness(route.requestId), getApplicationDetail(route.requestId)]);
  const result = readiness.data;
  const letter = detail.data.letterOfCredit;
  renderShell({
    breadcrumbs: [{ label: 'Danh sách phát hành', path: '/trade-ops/issuance' }, { label: route.requestId }],
    pageTitle: 'Kiểm tra cuối và phát hành L/C',
    pageSubtitle: `Hồ sơ ${route.requestId} • ${detail.data.customerName}`,
    pageActionsHtml: `<a href="#/trade-ops/lc/${encodeURIComponent(route.requestId)}/payments" class="ds-btn ds-btn-secondary ds-btn-sm">Ký quỹ & phí</a><a href="#/trade-ops/lc/${encodeURIComponent(route.requestId)}/draft" class="ds-btn ds-btn-secondary ds-btn-sm">Nội dung L/C</a>`,
    contentHtml: `
      ${result.needsConfirmation ? renderInlineNotice('Đây là mô phỏng Frontend. Không gửi SWIFT hoặc thanh toán thật; quy tắc nghiệp vụ Backend cần xác nhận.', 'warning') : ''}
      <div class="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(300px,0.7fr)] gap-5">
        <section class="ds-card p-5">
          <h2 class="text-base font-bold text-ink">Danh sách điều kiện phát hành</h2>
          <ul class="mt-4 space-y-3">
            ${result.checks.map((check) => `<li class="flex items-start gap-3 rounded-lg border ${check.passed ? 'border-status-success-border bg-status-success-bg' : 'border-status-warning-border bg-status-warning-bg'} p-3"><span class="mt-0.5 text-sm font-bold ${check.passed ? 'text-status-success' : 'text-status-warning'}" aria-hidden="true">${check.passed ? '✓' : '!'}</span><div><p class="text-sm font-semibold text-ink">${escapeHtml(check.label)}</p><p class="mt-1 text-xs text-ink-secondary">${check.passed ? 'Đã đáp ứng' : 'Chưa đáp ứng'}</p></div></li>`).join('')}
          </ul>
          <p class="mt-4 text-sm font-semibold ${result.ready ? 'text-status-success' : 'text-status-warning'}">${result.ready ? 'Hồ sơ đã sẵn sàng phát hành.' : 'Còn điều kiện cần hoàn tất trước khi phát hành.'}</p>
          <button type="button" id="issue-letter" class="ds-btn ds-btn-primary mt-4" ${result.ready ? '' : 'disabled'}>${result.ready ? 'Xác nhận phát hành mô phỏng' : 'Chưa thể phát hành'}</button>
        </section>
        <aside class="ds-card p-5">
          <h2 class="text-base font-bold text-ink">Thông tin L/C</h2>
          ${letter ? `<dl class="mt-4 space-y-3 text-sm"><div><dt class="text-xs text-ink-muted">Số L/C</dt><dd class="mt-1 font-mono font-semibold">${escapeHtml(letter.soLC)}</dd></div><div><dt class="text-xs text-ink-muted">Ngày phát hành</dt><dd class="mt-1">${escapeHtml(formatDate(letter.ngayPhatHanh))}</dd></div><div><dt class="text-xs text-ink-muted">Số tiền</dt><dd class="mt-1">${escapeHtml(formatCurrency(letter.soTien, letter.loaiTien))}</dd></div></dl>` : '<p class="mt-3 text-sm text-ink-muted">Chưa có thư tín dụng phát hành.</p>'}
        </aside>
      </div>
    `,
  });
  document.getElementById('issue-letter')?.addEventListener('click', () => {
    openConfirmModal({
      title: 'Phát hành L/C mô phỏng?',
      description: 'Thao tác chỉ tạo dữ liệu mock trong giao diện. Không gửi SWIFT và không phát sinh thanh toán thật.',
      confirmLabel: 'Phát hành mô phỏng',
      onConfirm: async () => {
        try {
          const response = await issueLetterOfCredit(route.requestId, { confirm: true }, { employeeId: session.user.entityId });
          showToast({ type: 'success', title: 'Đã phát hành mô phỏng', message: response.message });
          await mountIssuance({ session, renderShell, route });
        } catch (error) {
          showToast({ type: 'error', title: 'Không thể phát hành', message: error.message });
        }
      },
    });
  });
}

export async function mountLcWorkflowPage({ session, renderShell, route }) {
  if (['intake-list', 'supplement-list', 'proposal-list', 'approval-list'].includes(route.screen)) return mountQueue({ session, renderShell, route });
  if (route.screen === 'document-check') return mountDocumentCheck({ session, renderShell, route });
  if (route.screen === 'opening-assessment') return mountAssessment({ session, renderShell, route });
  if (route.screen === 'proposal') return mountProposal({ session, renderShell, route });
  if (route.screen === 'approval') return mountApproval({ session, renderShell, route });
  if (route.screen === 'payments') return mountPayments({ session, renderShell, route });
  if (route.screen === 'letter-draft') return mountLetterDraft({ renderShell, route });
  if (route.screen === 'issuance') return mountIssuance({ session, renderShell, route });
  throw new Error(`Unknown workflow screen: ${route.screen}`);
}
