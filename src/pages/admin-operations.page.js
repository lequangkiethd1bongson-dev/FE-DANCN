import { bindDataTableEvents, renderDataTableCard } from '../components/data-table.js';
import { renderFormFields, renderInlineNotice, renderTimeline, formValues, showFieldErrors, escapeColumn } from '../components/page-helpers.js';
import { renderDomainBadge, renderStatusBadge } from '../components/badge.js';
import { showToast } from '../components/toast.js';
import { ACTOR_CODES } from '../constants/actors.js';
import { getActionLabel } from '../constants/statuses.js';
import { getMasterOptions } from '../services/master-data.service.js';
import { getApplicationHistory } from '../services/workflow.service.js';
import {
  getAuditRows,
  getNotifications,
  getReportData,
  markNotificationRead,
  saveAdminRecord,
  searchWorkflow,
  listAdminRecords,
} from '../services/admin.service.js';
import { escapeHtml, formatCurrency, formatDate, formatDateTime } from '../utils/format.js';

const RESOURCE_CONFIG = {
  employees: {
    title: 'Nhân viên',
    key: 'maNV',
    fields: [
      { name: 'hoTen', label: 'Họ và tên', required: true },
      { name: 'ngaySinh', label: 'Ngày sinh', type: 'date' },
      { name: 'gioiTinh', label: 'Giới tính', type: 'select', options: ['Nam', 'Nữ', 'Khác'] },
      { name: 'soDienThoai', label: 'Số điện thoại' },
      { name: 'email', label: 'Email', type: 'email', required: true },
      { name: 'diaChi', label: 'Địa chỉ', type: 'textarea', className: 'md:col-span-2' },
      { name: 'ngayVaoLam', label: 'Ngày vào làm', type: 'date' },
      { name: 'maBoPhan', label: 'Bộ phận', type: 'select', required: true, options: [] },
      { name: 'maVaiTro', label: 'Vai trò', type: 'select', required: true, options: [] },
      { name: 'trangThaiLamViec', label: 'Trạng thái làm việc', type: 'select', options: [{ value: 'DANG_LAM_VIEC', label: 'Đang làm việc' }, { value: 'TAM_NGHI', label: 'Tạm nghỉ' }, { value: 'NGHI_VIEC', label: 'Nghỉ việc' }] },
    ],
    columns: ['maNV', 'hoTen', 'email', 'maBoPhan', 'maVaiTro', 'trangThaiLamViec'],
    labels: ['Mã nhân viên', 'Họ tên', 'Email', 'Bộ phận', 'Vai trò', 'Trạng thái'],
  },
  departments: {
    title: 'Bộ phận',
    key: 'maBoPhan',
    fields: [{ name: 'tenBoPhan', label: 'Tên bộ phận', required: true }, { name: 'moTa', label: 'Mô tả', type: 'textarea' }, { name: 'trangThai', label: 'Trạng thái', type: 'select', options: [{ value: 'HOAT_DONG', label: 'Đang hoạt động' }, { value: 'NGUNG_HOAT_DONG', label: 'Ngừng hoạt động' }] }],
    columns: ['maBoPhan', 'tenBoPhan', 'moTa', 'trangThai'],
    labels: ['Mã bộ phận', 'Tên bộ phận', 'Mô tả', 'Trạng thái'],
  },
  roles: {
    title: 'Vai trò',
    key: 'maVaiTro',
    fields: [{ name: 'tenVaiTro', label: 'Tên vai trò', required: true }, { name: 'moTa', label: 'Mô tả', type: 'textarea' }, { name: 'quyenHan', label: 'Quyền hạn', type: 'textarea' }, { name: 'trangThai', label: 'Trạng thái', type: 'select', options: [{ value: 'HOAT_DONG', label: 'Đang hoạt động' }, { value: 'NGUNG_HOAT_DONG', label: 'Ngừng hoạt động' }] }],
    columns: ['maVaiTro', 'tenVaiTro', 'moTa', 'trangThai'],
    labels: ['Mã vai trò', 'Tên vai trò', 'Mô tả', 'Trạng thái'],
  },
  documentTypes: {
    title: 'Loại chứng từ',
    key: 'maLoaiChungTu',
    fields: [{ name: 'tenLoaiChungTu', label: 'Tên loại chứng từ', required: true }, { name: 'nhomChungTu', label: 'Nhóm chứng từ', required: true }, { name: 'moTa', label: 'Mô tả', type: 'textarea' }, { name: 'batBuoc', label: 'Bắt buộc', type: 'checkbox' }, { name: 'dieuKienApDung', label: 'Điều kiện áp dụng', type: 'textarea' }],
    columns: ['maLoaiChungTu', 'tenLoaiChungTu', 'nhomChungTu', 'batBuoc', 'dieuKienApDung'],
    labels: ['Mã', 'Tên chứng từ', 'Nhóm', 'Bắt buộc', 'Điều kiện'],
  },
  statuses: {
    title: 'Trạng thái',
    key: 'maTrangThai',
    fields: [{ name: 'tenTrangThai', label: 'Tên trạng thái', required: true }, { name: 'moTa', label: 'Mô tả', type: 'textarea' }, { name: 'thuTu', label: 'Thứ tự', type: 'number' }, { name: 'nhomTrangThai', label: 'Nhóm trạng thái', required: true }, { name: 'laTrangThaiKetThuc', label: 'Trạng thái kết thúc', type: 'checkbox' }],
    columns: ['maTrangThai', 'tenTrangThai', 'thuTu', 'nhomTrangThai', 'laTrangThaiKetThuc'],
    labels: ['Mã', 'Tên trạng thái', 'Thứ tự', 'Nhóm', 'Kết thúc'],
  },
  lcTypes: {
    title: 'Loại L/C',
    key: 'maLoaiLC',
    fields: [{ name: 'tenLoaiLC', label: 'Tên loại L/C', required: true }, { name: 'moTa', label: 'Mô tả', type: 'textarea' }],
    columns: ['maLoaiLC', 'tenLoaiLC', 'moTa'],
    labels: ['Mã', 'Tên loại L/C', 'Mô tả'],
  },
  customers: {
    title: 'Khách hàng doanh nghiệp',
    key: 'maKHDN',
    fields: [
      { name: 'tenDoanhNghiep', label: 'Tên doanh nghiệp', required: true }, { name: 'maSoThue', label: 'Mã số thuế', required: true },
      { name: 'soGiayPhepThanhLap', label: 'Số giấy phép thành lập' }, { name: 'soGiayDKKD', label: 'Số giấy đăng ký kinh doanh' },
      { name: 'ngayCapDKKD', label: 'Ngày cấp đăng ký', type: 'date' }, { name: 'noiCapDKKD', label: 'Nơi cấp đăng ký' },
      { name: 'diaChiTruSo', label: 'Địa chỉ trụ sở', type: 'textarea' }, { name: 'quocGia', label: 'Quốc gia' },
      { name: 'soDienThoai', label: 'Số điện thoại' }, { name: 'email', label: 'Email', type: 'email', required: true },
      { name: 'hoTenNguoiDaiDien', label: 'Người đại diện' }, { name: 'chucVuNguoiDaiDien', label: 'Chức vụ' },
      { name: 'trangThai', label: 'Trạng thái', type: 'select', options: [{ value: 'HOAT_DONG', label: 'Đang hoạt động' }, { value: 'NGUNG_HOAT_DONG', label: 'Ngừng hoạt động' }] },
    ],
    columns: ['maKHDN', 'tenDoanhNghiep', 'maSoThue', 'email', 'soDienThoai', 'trangThai'],
    labels: ['Mã', 'Doanh nghiệp', 'Mã số thuế', 'Email', 'Điện thoại', 'Trạng thái'],
  },
  beneficiaries: {
    title: 'Bên thụ hưởng',
    key: 'maBTH',
    fields: [{ name: 'tenBenThuHuong', label: 'Tên bên thụ hưởng', required: true }, { name: 'diaChi', label: 'Địa chỉ', type: 'textarea' }, { name: 'quocGia', label: 'Quốc gia', required: true }, { name: 'soTaiKhoan', label: 'Số tài khoản' }, { name: 'tenNganHangThuHuong', label: 'Ngân hàng thụ hưởng' }, { name: 'maSWIFTNganHang', label: 'Mã SWIFT' }],
    columns: ['maBTH', 'tenBenThuHuong', 'quocGia', 'soTaiKhoan', 'tenNganHangThuHuong', 'maSWIFTNganHang'],
    labels: ['Mã', 'Tên bên thụ hưởng', 'Quốc gia', 'Số tài khoản', 'Ngân hàng', 'SWIFT'],
  },
  banks: {
    title: 'Ngân hàng liên quan',
    key: 'maNganHang',
    fields: [{ name: 'tenNganHang', label: 'Tên ngân hàng', required: true }, { name: 'maSWIFT', label: 'Mã SWIFT', required: true }, { name: 'tenChiNhanh', label: 'Tên chi nhánh' }, { name: 'diaChi', label: 'Địa chỉ', type: 'textarea' }, { name: 'quocGia', label: 'Quốc gia' }, { name: 'soDienThoai', label: 'Số điện thoại' }, { name: 'email', label: 'Email', type: 'email' }],
    columns: ['maNganHang', 'tenNganHang', 'maSWIFT', 'tenChiNhanh', 'quocGia'],
    labels: ['Mã', 'Ngân hàng', 'SWIFT', 'Chi nhánh', 'Quốc gia'],
  },
  creditLimits: {
    title: 'Hạn mức tín dụng',
    key: 'maHanMuc',
    fields: [
      { name: 'maKHDN', label: 'Khách hàng', type: 'select', required: true, options: [] },
      { name: 'soTienHanMuc', label: 'Số tiền hạn mức', type: 'number', required: true, min: 0.01, step: '0.01' },
      { name: 'loaiTien', label: 'Loại tiền', type: 'select', required: true, options: ['USD', 'EUR', 'VND', 'JPY'] },
      { name: 'ngayHieuLuc', label: 'Ngày hiệu lực', type: 'date' }, { name: 'ngayHetHan', label: 'Ngày hết hạn', type: 'date' },
      { name: 'dieuKienKyQuy', label: 'Điều kiện ký quỹ', type: 'textarea' }, { name: 'trangThaiHanMuc', label: 'Trạng thái hạn mức', type: 'select', options: [{ value: 'CON_HIEU_LUC', label: 'Còn hiệu lực' }, { value: 'SAP_HET_HAN', label: 'Sắp hết hạn' }, { value: 'HET_HAN', label: 'Hết hạn' }, { value: 'TAM_DUNG', label: 'Tạm dừng' }] },
    ],
    columns: ['maHanMuc', 'maKHDN', 'soTienHanMuc', 'loaiTien', 'ngayHieuLuc', 'ngayHetHan', 'trangThaiHanMuc'],
    labels: ['Mã hạn mức', 'Mã khách hàng', 'Số tiền', 'Tiền tệ', 'Từ ngày', 'Đến ngày', 'Trạng thái'],
  },
};

const TAB_SETS = {
  'admin-organization': ['departments', 'roles'],
  'admin-master-data': ['documentTypes', 'statuses', 'lcTypes'],
  'admin-parties': ['customers', 'beneficiaries', 'banks'],
};

const RESOURCE_TABLE_LABELS = {
  employees: 'NHANVIEN',
  departments: 'BOPHAN',
  roles: 'VAITRO',
  documentTypes: 'LOAICHUNGTU',
  statuses: 'TRANGTHAI',
  lcTypes: 'LOAILC',
  customers: 'KHACHHANGDN',
  beneficiaries: 'BENTHUHUONG',
  banks: 'NGANHANGLIENQUAN',
  creditLimits: 'HANMUC',
};

const resourceViewState = new Map();

async function mountResourceManager({ renderShell, route }) {
  const resources = TAB_SETS[route.screen] || [route.screen === 'admin-employees' ? 'employees' : 'creditLimits'];
  const savedState = resourceViewState.get(route.path);
  let resource = savedState?.resource || resources[0];
  let search = savedState?.search || '';
  let page = savedState?.page || 1;
  let selected = savedState?.selected || null;
  let showForm = savedState?.showForm || false;
  let viewMode = savedState?.viewMode || 'table';
  let animateTabPanel = false;
  const saveViewState = () => resourceViewState.set(route.path, { resource, search, page, selected, showForm, viewMode });
  const title = resources.length > 1 ? ({
    'admin-organization': 'Quản lý bộ phận và vai trò',
    'admin-master-data': 'Quản lý danh mục nghiệp vụ',
    'admin-parties': 'Khách hàng, bên thụ hưởng và ngân hàng',
  }[route.screen]) : RESOURCE_CONFIG[resource].title;

  const render = async () => {
    saveViewState();
    const baseConfig = RESOURCE_CONFIG[resource];
    const masterOptions = ['employees', 'creditLimits'].includes(resource) ? await getMasterOptions() : null;
    const config = !masterOptions
      ? baseConfig
      : {
          ...baseConfig,
          fields: baseConfig.fields.map((field) => {
            if (resource === 'employees' && field.name === 'maBoPhan') {
              return { ...field, options: (masterOptions.departments || []).map((row) => ({ value: row.maBoPhan, label: row.tenBoPhan })) };
            }
            if (resource === 'employees' && field.name === 'maVaiTro') {
              return { ...field, options: (masterOptions.roles || []).map((row) => ({ value: row.maVaiTro, label: row.tenVaiTro })) };
            }
            if (resource === 'creditLimits' && field.name === 'maKHDN') {
              return { ...field, options: (masterOptions.customers || []).map((row) => ({ value: row.maKHDN, label: row.tenDoanhNghiep })) };
            }
            return field;
          }),
        };
    renderShell({ breadcrumbs: [{ label: 'Tổng quan', path: route.path.startsWith('/credit/') ? '/credit/dashboard' : '/admin/dashboard' }, { label: title }], pageTitle: title, pageSubtitle: `Quản lý danh mục ${config.title.toLowerCase()} trong hệ thống.`, contentHtml: '<div class="ds-card p-5" role="status">Đang tải dữ liệu…</div>' });
    try {
      const response = await listAdminRecords(resource, { keyword: search, page, size: 20 });
      const rows = response.data;
      const columns = config.columns.map((key, index) => escapeColumn(key, config.labels[index], (row) => {
        const value = row[key];
        if (typeof value === 'boolean') return value ? 'Có' : 'Không';
        if (key === 'ngayHieuLuc' || key === 'ngayHetHan') return escapeHtml(formatDate(value));
        if (key === 'soTienHanMuc') return escapeHtml(formatCurrency(value, row.loaiTien));
        if (key === 'trangThai' || key === 'trangThaiLamViec' || key === 'trangThaiHanMuc') return renderDomainBadge(value);
        return escapeHtml(value ?? '—');
      }));
      columns.push({
        key: 'actions',
        label: 'Thao tác',
        cardRole: 'action',
        render: (row) => `<button type="button" class="ds-btn ds-btn-secondary ds-btn-sm" data-edit-id="${escapeHtml(row[config.key])}">Chỉnh sửa</button>`,
      });
      const tabs = resources.length > 1 ? `<div class="inline-flex flex-wrap gap-1.5 p-1.5 rounded-xl border border-line bg-surface shadow-card" role="tablist" aria-label="Danh mục quản trị">${resources.map((item) => `<button id="resource-tab-${item}" class="ds-btn ds-btn-sm ${item === resource ? 'ds-btn-primary' : 'ds-btn-ghost'}" data-resource="${item}" type="button" role="tab" aria-selected="${item === resource}" aria-controls="resource-panel" tabindex="${item === resource ? 0 : -1}">${escapeHtml(RESOURCE_CONFIG[item].title)}</button>`).join('')}</div>` : '';
      const referenceNotice = '';
      const formHtml = showForm ? `
        <section class="ds-card overflow-hidden">
          <div class="ds-card-header-band flex items-start justify-between gap-3">
            <div>
              <h2 class="text-base font-bold text-ink">${selected ? `Cập nhật ${escapeHtml(config.title.toLowerCase())}` : `Tạo ${escapeHtml(config.title.toLowerCase())}`}</h2>
              <p class="mt-0.5 text-xs text-ink-muted">Điền đầy đủ thông tin bắt buộc trước khi lưu bản ghi.</p>
            </div>
            <button type="button" class="ds-btn ds-btn-ghost ds-btn-sm" id="cancel-resource-form">Đóng</button>
          </div>
          <form id="resource-form" class="p-5 grid grid-cols-1 md:grid-cols-2 gap-4" novalidate>
            ${renderFormFields(config.fields, selected || {}, {}, { prefix: 'resource-form' })}
            <div class="md:col-span-2 pt-3 border-t border-line flex justify-end"><button class="ds-btn ds-btn-primary" id="resource-save" type="submit">${selected ? 'Lưu thay đổi' : 'Tạo bản ghi'}</button></div>
          </form>
        </section>` : '';
      const table = renderDataTableCard({
        idPrefix: 'resource-table',
        title: config.title,
        subtitle: `${response.meta.total} bản ghi`,
        searchValue: search,
        searchPlaceholder: `Tìm trong ${config.title.toLowerCase()}…`,
        showStatusFilter: false,
        columns,
        rows,
        meta: { page: response.meta.page, pageSize: response.meta.size, totalItems: response.meta.total, totalPages: response.meta.totalPages },
        viewMode,
      });
      renderShell({
        breadcrumbs: [{ label: 'Tổng quan', path: route.path.startsWith('/credit/') ? '/credit/dashboard' : '/admin/dashboard' }, { label: title }],
        pageTitle: title,
        pageSubtitle: `Danh mục ${config.title.toLowerCase()} • ${response.meta.total} bản ghi`,
        pageActionsHtml: `<button type="button" class="ds-btn ds-btn-primary ds-btn-sm" id="new-resource">Thêm ${escapeHtml(config.title.toLowerCase())}</button>`,
        contentHtml: `${tabs}<section ${resources.length > 1 ? `id="resource-panel" role="tabpanel" tabindex="0" aria-labelledby="resource-tab-${resource}"` : ''} class="${animateTabPanel ? 'tab-panel ' : ''}space-y-4">${referenceNotice}${formHtml}${table}</section>`,
      });
      animateTabPanel = false;
      const selectResource = async (targetResource) => {
        if (!resources.includes(targetResource) || targetResource === resource) return;
        resource = targetResource;
        search = '';
        page = 1;
        selected = null;
        showForm = false;
        animateTabPanel = true;
        await render();
        document.getElementById(`resource-tab-${resource}`)?.focus({ preventScroll: true });
      };
      document.querySelectorAll('[data-resource]').forEach((button) => {
        button.addEventListener('click', () => selectResource(button.dataset.resource));
        button.addEventListener('keydown', (event) => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
          event.preventDefault();
          const currentIndex = resources.indexOf(resource);
          const nextIndex = event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? resources.length - 1
              : (currentIndex + (event.key === 'ArrowRight' ? 1 : resources.length - 1)) % resources.length;
          selectResource(resources[nextIndex]);
        });
      });
      document.getElementById('new-resource')?.addEventListener('click', () => { selected = null; showForm = true; render(); });
      document.getElementById('cancel-resource-form')?.addEventListener('click', () => { selected = null; showForm = false; render(); });
      document.querySelectorAll('[data-edit-id]').forEach((button) => button.addEventListener('click', () => {
        selected = rows.find((row) => row[config.key] === button.dataset.editId) || null;
        showForm = true;
        render();
      }));
      bindDataTableEvents({
        idPrefix: 'resource-table',
        onSearch: (value) => { search = value; page = 1; render(); },
        onPrevPage: () => { page = Math.max(1, page - 1); render(); },
        onNextPage: () => { page = Math.min(response.meta.totalPages, page + 1); render(); },
        onResetFilter: () => { search = ''; page = 1; render(); },
        onViewModeChange: (value) => { viewMode = value; render(); },
      });
      document.getElementById('resource-form')?.addEventListener('submit', async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const values = formValues(form);
        for (const field of config.fields) {
          if (field.type === 'number' && values[field.name] !== '') values[field.name] = Number(values[field.name]);
        }
        try {
          const result = await saveAdminRecord(resource, values, { id: selected?.[config.key] || null });
          showToast({ type: 'success', title: selected ? 'Đã cập nhật bản ghi' : 'Đã tạo bản ghi', message: result.message });
          selected = null;
          showForm = false;
          render();
        } catch (error) {
          showFieldErrors(form, error.payload?.error?.details || []);
          showToast({ type: 'error', title: 'Không thể lưu bản ghi', message: error.message });
        }
      });
    } catch (error) {
      renderShell({ pageTitle: title, contentHtml: `<div class="ds-card p-5" role="alert">${escapeHtml(error.message)}<button id="resource-retry" class="ds-btn ds-btn-secondary ds-btn-sm ml-3">Thử lại</button></div>` });
      document.getElementById('resource-retry')?.addEventListener('click', render);
    }
  };
  await render();
}

async function mountSearch({ session, renderShell }) {
  const customerId = session.user.actorCode === ACTOR_CODES.CUSTOMER ? session.user.entityId : null;
  const state = { keyword: '', statusId: 'ALL', fromDate: '', toDate: '', page: 1, size: 10, selectedId: '', viewMode: 'table' };
  const detailPath = (requestId) => session.user.actorCode === ACTOR_CODES.CUSTOMER
    ? `/customer/lc/${encodeURIComponent(requestId)}`
    : session.user.actorCode === ACTOR_CODES.MANAGER
      ? `/manager/approvals/${encodeURIComponent(requestId)}`
      : session.user.actorCode === ACTOR_CODES.CREDIT
        ? `/credit/lc/${encodeURIComponent(requestId)}/assessment`
        : `/trade-ops/lc/${encodeURIComponent(requestId)}/check`;
  const render = async () => {
    const [results, history, masterOptions] = await Promise.all([
      searchWorkflow({ ...state, customerId }),
      state.selectedId ? getApplicationHistory(state.selectedId) : Promise.resolve({ data: [] }),
      getMasterOptions(),
    ]);
    const statuses = masterOptions.statuses || [];
    const selected = results.data.find((item) => item.requestId === state.selectedId);
    renderShell({
      breadcrumbs: [{ label: 'Tra cứu' }],
      pageTitle: 'Tra cứu hồ sơ và lịch sử xử lý',
      pageSubtitle: 'Tìm theo mã hồ sơ, doanh nghiệp, bên thụ hưởng, số hợp đồng hoặc số L/C.',
      contentHtml: `
        <section class="ds-card overflow-hidden">
          <div class="ds-card-header-band"><h2 class="text-sm font-bold text-ink">Điều kiện tra cứu</h2></div>
          <form id="search-form" class="p-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            <label class="xl:col-span-2"><span class="ds-label">Từ khóa</span><input name="keyword" class="ds-input" value="${escapeHtml(state.keyword)}" placeholder="Mã hồ sơ, tên doanh nghiệp, số hợp đồng…" /></label>
            <label><span class="ds-label">Trạng thái</span><select name="statusId" class="ds-select"><option value="ALL">Tất cả</option>${statuses.map((item) => `<option value="${escapeHtml(item.maTrangThai)}" ${state.statusId === item.maTrangThai ? 'selected' : ''}>${escapeHtml(item.tenTrangThai)}</option>`).join('')}</select></label>
            <label><span class="ds-label">Từ ngày</span><input name="fromDate" type="date" class="ds-input" value="${escapeHtml(state.fromDate)}" /></label>
            <label><span class="ds-label">Đến ngày</span><input name="toDate" type="date" class="ds-input" value="${escapeHtml(state.toDate)}" /></label>
            <div class="sm:col-span-2 xl:col-span-4 flex justify-end"><button type="submit" class="ds-btn ds-btn-primary">Tìm hồ sơ</button></div>
          </form>
        </section>
        <div class="grid grid-cols-1 xl:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.7fr)] gap-5">
          ${renderDataTableCard({
            idPrefix: 'search-results',
            title: 'Kết quả tra cứu',
            subtitle: `${results.meta.total} hồ sơ phù hợp • Nhấp vào một dòng để xem lịch sử xử lý`,
            showStatusFilter: false,
            columns: [
              escapeColumn('requestId', 'Mã hồ sơ', (row) => `<a href="#${detailPath(row.requestId)}" class="font-mono text-xs font-semibold text-primary hover:underline">${escapeHtml(row.requestId)}</a>`),
              escapeColumn('customerName', 'Doanh nghiệp'),
              escapeColumn('beneficiaryName', 'Bên thụ hưởng'),
              escapeColumn('contractNumber', 'Số hợp đồng'),
              escapeColumn('statusName', 'Trạng thái', (row) => renderStatusBadge(row.statusId, row.statusName), 'left', 'full'),
            ],
            rows: results.data,
            meta: { page: results.meta.page, pageSize: results.meta.size, totalItems: results.meta.total, totalPages: results.meta.totalPages },
            viewMode: state.viewMode,
          })}
          <section class="ds-card overflow-hidden h-fit">
            <div class="ds-card-header-band"><h2 class="text-base font-bold text-ink">${selected ? `Lịch sử ${escapeHtml(state.selectedId)}` : 'Lịch sử xử lý'}</h2></div>
            <div class="p-5">${selected ? renderTimeline(history.data) : '<p class="text-sm text-ink-muted">Chọn một hồ sơ trong danh sách để xem lịch sử.</p>'}</div>
          </section>
        </div>
      `,
    });
    document.getElementById('search-form')?.addEventListener('submit', (event) => {
      event.preventDefault();
      Object.assign(state, formValues(event.currentTarget), { page: 1 });
      render();
    });
    document.querySelectorAll('#search-results tbody tr').forEach((row) => row.addEventListener('click', (event) => {
      if (event.target.closest('a,button,input,select')) return;
      const id = row.querySelector('a')?.textContent?.trim();
      if (id) { state.selectedId = id; render(); }
    }));
    bindDataTableEvents({
      idPrefix: 'search-results',
      onPrevPage: () => { state.page = Math.max(1, state.page - 1); render(); },
      onNextPage: () => { state.page += 1; render(); },
      onViewModeChange: (mode) => { state.viewMode = mode; render(); },
    });
  };
  await render();
}

async function mountReports({ renderShell }) {
  const state = { fromDate: '', toDate: '', statusId: 'ALL', lcTypeId: 'ALL', employeeId: 'ALL', currency: 'ALL' };
  const masterOptions = await getMasterOptions();
  const statuses = masterOptions.statuses || [];
  const lcTypes = masterOptions.lcTypes || [];
  const employees = masterOptions.employees || [];
  const render = async () => {
    const response = await getReportData(state);
    const data = response.data;
    const maxCount = Math.max(1, ...data.byStatus.map((item) => item.count));
    renderShell({
      breadcrumbs: [{ label: 'Báo cáo' }],
      pageTitle: 'Báo cáo và thống kê',
      pageSubtitle: 'Giá trị tài chính được tổng hợp riêng theo từng loại tiền, không cộng gộp khi chưa có tỷ giá quy đổi.',
      contentHtml: `
        <section class="ds-card overflow-hidden">
          <div class="ds-card-header-band"><h2 class="text-sm font-bold text-ink">Bộ lọc báo cáo</h2></div>
          <form id="report-filter" class="p-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-3 items-end">
            <label><span class="ds-label">Từ ngày</span><input class="ds-input" name="fromDate" type="date" value="${escapeHtml(state.fromDate)}" /></label>
            <label><span class="ds-label">Đến ngày</span><input class="ds-input" name="toDate" type="date" value="${escapeHtml(state.toDate)}" /></label>
            <label><span class="ds-label">Trạng thái</span><select name="statusId" class="ds-select"><option value="ALL">Tất cả</option>${statuses.map((item) => `<option value="${escapeHtml(item.maTrangThai)}" ${state.statusId === item.maTrangThai ? 'selected' : ''}>${escapeHtml(item.tenTrangThai)}</option>`).join('')}</select></label>
            <label><span class="ds-label">Loại L/C</span><select name="lcTypeId" class="ds-select"><option value="ALL">Tất cả</option>${lcTypes.map((item) => `<option value="${escapeHtml(item.maLoaiLC)}" ${state.lcTypeId === item.maLoaiLC ? 'selected' : ''}>${escapeHtml(item.tenLoaiLC)}</option>`).join('')}</select></label>
            <label><span class="ds-label">Nhân viên</span><select name="employeeId" class="ds-select"><option value="ALL">Tất cả</option>${employees.map((item) => `<option value="${escapeHtml(item.maNV)}" ${state.employeeId === item.maNV ? 'selected' : ''}>${escapeHtml(item.hoTen)}</option>`).join('')}</select></label>
            <label><span class="ds-label">Loại tiền</span><select name="currency" class="ds-select">${['ALL', 'USD', 'EUR', 'VND', 'JPY'].map((item) => `<option value="${item}" ${state.currency === item ? 'selected' : ''}>${item === 'ALL' ? 'Tất cả' : item}</option>`).join('')}</select></label>
            <div class="sm:col-span-2 xl:col-span-6 flex justify-end"><button type="submit" class="ds-btn ds-btn-primary">Áp dụng bộ lọc</button></div>
          </form>
        </section>
        <section class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 kpi-stagger">
          ${[
            ['Tổng hồ sơ', data.overview.totalApplications, 'text-primary'],
            ['Đã phát hành', data.overview.issuedCount, 'text-status-success'],
            ['Đang xử lý', data.overview.pendingCount, 'text-status-info'],
            ['Từ chối', data.overview.rejectedCount, 'text-status-error'],
          ].map(([label, count, color]) => `<article class="ds-card ds-kpi-card p-5"><p class="text-xs font-semibold text-ink-secondary">${label}</p><p class="mt-2 text-2xl font-bold tabular-nums ${color}">${count}</p></article>`).join('')}
        </section>
        <div class="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <section class="ds-card overflow-hidden">
            <div class="ds-card-header-band"><h2 class="text-base font-bold text-ink">Hồ sơ theo trạng thái</h2></div>
            <div class="p-5 space-y-4">${data.byStatus.length ? data.byStatus.map((item) => `<div><div class="flex justify-between gap-3 text-sm"><span class="text-ink-secondary font-medium">${escapeHtml(item.statusName)}</span><strong class="font-mono tabular-nums text-ink">${item.count}</strong></div><div class="mt-2 h-2 rounded-full bg-surface-subtle overflow-hidden"><div class="progress-fill h-full rounded-full bg-primary" style="width:${Math.max(4, item.count / maxCount * 100)}%"></div></div></div>`).join('') : '<p class="text-sm text-ink-muted">Không có dữ liệu trong khoảng thời gian này.</p>'}</div>
          </section>
          <section class="ds-card overflow-hidden">
            <div class="ds-card-header-band"><h2 class="text-base font-bold text-ink">Tổng hợp theo loại tiền</h2></div>
            <div class="overflow-x-auto"><table class="ds-table"><thead><tr><th>Tiền tệ</th><th>Giá trị đề nghị</th><th>Đã phát hành</th><th>Phí đã thu</th><th>Ký quỹ đã thu</th></tr></thead><tbody>${data.amountsByCurrency.map((item) => `<tr><td class="font-mono font-semibold text-primary">${escapeHtml(item.currency)}</td><td class="font-mono text-xs tabular-nums">${escapeHtml(formatCurrency(item.requestedAmount, item.currency))}</td><td class="font-mono text-xs tabular-nums">${escapeHtml(formatCurrency(item.issuedAmount, item.currency))}</td><td class="font-mono text-xs tabular-nums">${escapeHtml(formatCurrency(item.feesCollected, item.currency))}</td><td class="font-mono text-xs tabular-nums">${escapeHtml(formatCurrency(item.depositsCollected, item.currency))}</td></tr>`).join('')}</tbody></table></div>
          </section>
        </div>
        <section class="ds-card overflow-hidden">
          <div class="ds-card-header-band">
            <h2 class="text-base font-bold text-ink">Khối lượng hồ sơ theo nhân viên</h2>
            <p class="mt-0.5 text-xs text-ink-muted">Thống kê số lượng hồ sơ được phân công theo từng nhân viên nghiệp vụ.</p>
          </div>
          <div class="overflow-x-auto"><table class="ds-table"><thead><tr><th>Nhân viên</th><th class="text-right">Hồ sơ được phân công</th></tr></thead><tbody>${data.staffWorkload.map((item) => `<tr><td class="font-medium text-ink">${escapeHtml(item.employeeName)}</td><td class="text-right font-mono font-semibold tabular-nums">${item.assignedCount}</td></tr>`).join('')}</tbody></table></div>
        </section>
      `,
    });
    document.getElementById('report-filter')?.addEventListener('submit', (event) => {
      event.preventDefault();
      Object.assign(state, formValues(event.currentTarget));
      render();
    });
  };
  await render();
}

async function mountNotifications({ session, renderShell }) {
  const actor = session.user.actorCode;
  const response = await getNotifications();
  const notifications = (response.data?.items || []).map((item) => ({
    id: item.notificationId || item.id,
    title: item.action ? getActionLabel(item.action) : item.title,
    content: item.content,
    requestId: item.requestId,
    timestamp: item.timestamp,
    read: Boolean(item.read),
  }));
  const openPath = (id) => actor === ACTOR_CODES.CUSTOMER
    ? `/customer/lc/${encodeURIComponent(id)}`
    : actor === ACTOR_CODES.MANAGER
      ? `/manager/approvals/${encodeURIComponent(id)}`
      : actor === ACTOR_CODES.CREDIT
        ? `/credit/lc/${encodeURIComponent(id)}/assessment`
        : `/trade-ops/lc/${encodeURIComponent(id)}/check`;
  renderShell({
    breadcrumbs: [{ label: 'Thông báo' }],
    pageTitle: 'Trung tâm thông báo',
    pageSubtitle: 'Cập nhật biến động xử lý và trạng thái các hồ sơ L/C liên quan.',
    contentHtml: `
      <section class="space-y-3">
        ${notifications.length ? notifications.map((item) => `
          <article class="ds-card p-4 sm:p-5 border-l-4 ${item.read ? 'border-l-line' : 'border-l-primary bg-primary-soft/20'}">
            <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <h2 class="text-sm font-bold text-ink">${escapeHtml(item.title)}</h2>
                  ${item.read ? '<span class="ds-badge ds-badge-neutral">Đã đọc</span>' : '<span class="ds-badge ds-badge-info">Mới</span>'}
                </div>
                <p class="mt-2 text-sm text-ink-secondary leading-relaxed">${escapeHtml(item.content)}</p>
                <p class="mt-2 text-xs text-ink-muted font-mono">${escapeHtml(item.requestId)} • ${escapeHtml(formatDateTime(item.timestamp))}</p>
              </div>
              <div class="flex shrink-0 gap-2">
                <a class="ds-btn ds-btn-secondary ds-btn-sm" href="#${openPath(item.requestId)}">Mở hồ sơ</a>
                ${item.read ? '' : `<button type="button" class="ds-btn ds-btn-ghost ds-btn-sm" data-read-id="${escapeHtml(item.id)}">Đánh dấu đã đọc</button>`}
              </div>
            </div>
          </article>`).join('') : '<div class="ds-card p-6 text-sm text-ink-muted">Chưa có thông báo liên quan.</div>'}
      </section>
    `,
  });
  document.querySelectorAll('[data-read-id]').forEach((button) => button.addEventListener('click', async () => {
    await markNotificationRead(button.dataset.readId);
    await mountNotifications({ session, renderShell });
  }));
}

async function mountAuditLog({ renderShell }) {
  let keyword = '';
  let viewMode = 'table';
  const render = async () => {
    const rows = await getAuditRows(keyword);
    renderShell({
      breadcrumbs: [{ label: 'Quản trị', path: '/admin/dashboard' }, { label: 'Nhật ký xử lý' }],
      pageTitle: 'Tra cứu lịch sử xử lý',
      pageSubtitle: 'Nhật ký các sự kiện xử lý và thay đổi trạng thái hồ sơ trên toàn hệ thống.',
      contentHtml: renderDataTableCard({
        idPrefix: 'audit-table',
        title: 'Nhật ký nghiệp vụ',
        subtitle: `${rows.length} sự kiện`,
        searchValue: keyword,
        searchPlaceholder: 'Mã hồ sơ, hành động hoặc nội dung…',
        showStatusFilter: false,
        viewMode,
        columns: [
          escapeColumn('maHoSoLC', 'Mã hồ sơ', (row) => `<a href="#/admin/lc/${encodeURIComponent(row.maHoSoLC)}" class="font-mono text-xs font-semibold text-primary hover:underline">${escapeHtml(row.maHoSoLC)}</a>`),
          escapeColumn('hanhDong', 'Hành động', (row) => escapeHtml(getActionLabel(row.hanhDong))),
          escapeColumn('noiDung', 'Nội dung'),
          escapeColumn('thoiGian', 'Thời gian', (row) => escapeHtml(formatDateTime(row.thoiGian))),
          escapeColumn('maNV', 'Nhân viên'),
          escapeColumn('maKHDN', 'Khách hàng'),
        ],
        rows,
        meta: { page: 1, pageSize: Math.max(rows.length, 1), totalItems: rows.length, totalPages: rows.length ? 1 : 0 },
      }),
    });
    bindDataTableEvents({ idPrefix: 'audit-table', onSearch: (value) => { keyword = value; render(); }, onViewModeChange: (value) => { viewMode = value; render(); } });
  };
  await render();
}

export async function mountAdminOperationsPage({ session, renderShell, route }) {
  if (['admin-employees', 'admin-organization', 'admin-master-data', 'admin-parties', 'credit-limits'].includes(route.screen)) return mountResourceManager({ renderShell, route });
  if (route.screen === 'search') return mountSearch({ session, renderShell });
  if (route.screen === 'reports') return mountReports({ renderShell });
  if (route.screen === 'notifications') return mountNotifications({ session, renderShell });
  if (route.screen === 'audit-logs') return mountAuditLog({ renderShell });
  throw new Error(`Unknown operations screen: ${route.screen}`);
}
