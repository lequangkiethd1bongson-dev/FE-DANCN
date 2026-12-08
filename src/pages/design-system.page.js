import { renderBadge, renderStatusBadge } from '../components/badge.js';
import { openConfirmModal } from '../components/modal.js';
import { renderEmptyState, renderErrorState, renderLoadingState } from '../components/state-view.js';
import { showToast } from '../components/toast.js';

const COLOR_SWATCHES = [
  { name: 'Nền chính (Canvas)', token: '--bg-canvas', hex: '#F4F7F6', desc: 'Nền tổng thể dịu mắt cho ca làm việc dài' },
  { name: 'Bề mặt (Surface)', token: '--bg-surface', hex: '#FFFFFF', desc: 'Thẻ dữ liệu, bảng, biểu mẫu, modal' },
  { name: 'Bề mặt phụ (Subtle)', token: '--bg-surface-subtle', hex: '#EEF3F1', desc: 'Header bảng, vùng hover, nhóm phụ' },
  { name: 'Chủ đạo (Primary)', token: '--color-primary', hex: '#0F766E', desc: 'Deep Emerald Teal — hành động chính & điều hướng' },
  { name: 'Điểm nhấn (Accent)', token: '--color-accent', hex: '#EA580C', desc: 'Signal Transit Orange — điểm nhấn Logistics & CTA' },
  { name: 'Chữ chính (Ink)', token: '--text-primary', hex: '#132220', desc: 'Charcoal Teal độ tương phản cao (≥ 12:1)' },
  { name: 'Chữ phụ (Secondary)', token: '--text-secondary', hex: '#475D5A', desc: 'Nhãn, mô tả, tiêu đề cột bảng' },
  { name: 'Đường viền (Border)', token: '--border-default', hex: '#D7E1DF', desc: 'Phân tách thẻ, ô bảng và input' },
];

export function renderDesignSystemPage() {
  return `
    <div class="space-y-6">
      <!-- Palette Section -->
      <section class="ds-card p-6">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
          <div>
            <h2 class="text-base font-bold text-ink">1. Bảng màu thống nhất — Mineral Teal &amp; Signal Transit</h2>
            <p class="text-xs text-ink-secondary mt-0.5">
              Loại bỏ phong cách Navy – Trắng truyền thống; tối ưu độ tương phản và độ dịu mắt cho nghiệp vụ Ngân hàng &amp; Logistics.
            </p>
          </div>
          <span class="ds-badge ds-badge-primary">WCAG AA Contrast ≥ 4.5:1</span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          ${COLOR_SWATCHES.map(
            (sw) => `
            <div class="rounded-lg border border-line p-3 bg-surface">
              <div class="h-14 rounded-md border border-line mb-3" style="background-color: ${sw.hex};"></div>
              <p class="text-xs font-bold text-ink">${sw.name}</p>
              <p class="text-[11px] font-mono text-primary mt-0.5" translate="no">${sw.hex} • ${sw.token}</p>
              <p class="text-[11px] text-ink-secondary mt-1 leading-relaxed">${sw.desc}</p>
            </div>`
          ).join('')}
        </div>
      </section>

      <!-- Buttons & Badges -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section class="ds-card p-6 space-y-4">
          <h2 class="text-base font-bold text-ink">2. Hệ thống nút bấm (Buttons) &amp; Tương tác</h2>
          <div class="flex flex-wrap gap-3">
            <button type="button" id="ds-demo-toast" class="ds-btn ds-btn-primary">Nút chính (Primary)</button>
            <button type="button" id="ds-demo-accent" class="ds-btn ds-btn-accent">Điểm nhấn (Accent)</button>
            <button type="button" class="ds-btn ds-btn-secondary">Thứ cấp (Secondary)</button>
            <button type="button" class="ds-btn ds-btn-ghost">Ghost</button>
            <button type="button" id="ds-demo-modal" class="ds-btn ds-btn-danger">Mở Modal xác nhận</button>
            <button type="button" class="ds-btn ds-btn-primary" disabled>Vô hiệu hóa</button>
          </div>
          <p class="text-xs text-ink-secondary">
            Bấm <strong>Nút chính</strong> để kiểm tra Toast thông báo, hoặc <strong>Mở Modal xác nhận</strong> để kiểm tra hộp thoại chuẩn <span class="font-mono">&lt;dialog&gt;</span>.
          </p>
        </section>

        <section class="ds-card p-6 space-y-4">
          <h2 class="text-base font-bold text-ink">3. Trạng thái nghiệp vụ (Status Badges)</h2>
          <div class="flex flex-wrap gap-2.5">
            ${renderStatusBadge('TT01')}
            ${renderStatusBadge('TT02')}
            ${renderStatusBadge('TT04')}
            ${renderStatusBadge('TT05')}
            ${renderStatusBadge('TT06')}
            ${renderStatusBadge('TT07')}
            ${renderStatusBadge('TT08')}
            ${renderStatusBadge('TT09')}
          </div>
          <div class="flex flex-wrap gap-2.5 pt-2 border-t border-line">
            ${renderBadge('Thành công (Success)', 'success')}
            ${renderBadge('Cảnh báo (Warning)', 'warning')}
            ${renderBadge('Lỗi (Error)', 'error')}
            ${renderBadge('Chờ xử lý (Info)', 'info')}
          </div>
        </section>
      </div>

      <!-- States Preview -->
      <section class="ds-card p-6 space-y-4">
        <h2 class="text-base font-bold text-ink">4. Chuẩn trạng thái tải, rỗng và lỗi</h2>
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div class="rounded-lg border border-line bg-surface">
            ${renderLoadingState('Đang tải hồ sơ L/C…')}
          </div>
          <div class="rounded-lg border border-line bg-surface">
            ${renderEmptyState({
              title: 'Chưa có chứng từ đính kèm',
              description: 'Doanh nghiệp chưa tải lên chứng từ nào cho hồ sơ này.',
            })}
          </div>
          <div class="rounded-lg border border-line bg-surface">
            ${renderErrorState({
              title: 'Mất kết nối máy chủ',
              message: 'Không thể kết nối máy chủ. Kiểm tra mạng và thử lại.',
              retryId: 'ds-demo-retry',
            })}
          </div>
        </div>
      </section>
    </div>
  `;
}

export function bindDesignSystemEvents() {
  document.getElementById('ds-demo-toast')?.addEventListener('click', () => {
    showToast({
      type: 'success',
      title: 'Thông báo thành công',
      message: 'Hệ thống Design System IS063 đã sẵn sàng cho các màn hình nghiệp vụ.',
    });
  });

  document.getElementById('ds-demo-accent')?.addEventListener('click', () => {
    showToast({
      type: 'info',
      title: 'Trạng thái điều phối',
      message: 'Hồ sơ L/C đang chờ tiếp nhận xử lý tại quầy Trade Ops.',
    });
  });

  document.getElementById('ds-demo-modal')?.addEventListener('click', () => {
    openConfirmModal({
      title: 'Xác nhận thao tác nghiệp vụ',
      description: 'Hộp thoại xác nhận chuẩn Banking Enterprise trước khi thực hiện thao tác quan trọng.',
      variant: 'danger',
      details: [
        { label: 'Mã hồ sơ L/C', value: 'HS-LC-2026-001' },
        { label: 'Trạng thái hiện tại', value: 'Chờ cấp quản lý phê duyệt' },
      ],
      confirmLabel: 'Xác nhận kiểm thử',
      onConfirm: async () => {
        showToast({
          type: 'success',
          title: 'Đã xác nhận',
          message: 'Modal xác nhận hoạt động đúng chuẩn.',
        });
      },
    });
  });

  document.getElementById('ds-demo-retry')?.addEventListener('click', () => {
    showToast({ type: 'info', title: 'Thử lại', message: 'Đã kích hoạt thao tác tải lại dữ liệu.' });
  });
}
