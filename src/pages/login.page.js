import { ACTOR_CODES, ACTOR_LIST, ACTORS } from '../constants/actors.js';
import { MOCK_ACCOUNTS, login } from '../services/auth.service.js';
import { showToast } from '../components/toast.js';
import { escapeHtml } from '../utils/format.js';
import { iconSvg } from '../utils/icons.js';

/**
 * Màn hình AUTH-01: Đăng nhập hệ thống (Mock Login kiểm thử 5 Actor).
 */
export function renderLoginPage({ onLoginSuccess }) {
  const app = document.getElementById('app');
  if (!app) return;

  let selectedActor = ACTOR_CODES.CUSTOMER;
  let simulateMode = '';
  let isSubmitting = false;

  const getDefaultAccount = (actorCode) =>
    MOCK_ACCOUNTS.find((a) => a.actorCode === actorCode) || MOCK_ACCOUNTS[0];

  let formState = {
    username: getDefaultAccount(selectedActor).username,
    password: 'Password@123',
  };

  app.innerHTML = `
    <div class="min-h-screen bg-canvas flex flex-col lg:flex-row">
      <!-- Left Brand & Domain Panel -->
      <section class="lg:w-[44%] bg-primary-active text-white p-8 sm:p-12 flex flex-col justify-between relative overflow-hidden">
        <div class="relative z-10">
          <div class="inline-flex items-center gap-3">
            <div class="w-10 h-10 rounded-lg bg-white/15 border border-white/25 flex items-center justify-center font-mono font-bold text-sm" translate="no">
              IS063
            </div>
            <div>
              <p class="text-sm font-bold tracking-tight">Hệ thống Quản lý Hồ sơ Mở L/C</p>
              <p class="text-xs text-teal-100/85">Ngân hàng Thương mại • Thanh toán Quốc tế</p>
            </div>
          </div>

          <div class="mt-12 max-w-md">
            <span class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-medium text-teal-50">
              <span class="w-2 h-2 rounded-full bg-accent"></span>
              Môi trường Frontend Giai đoạn 1 (Mock API)
            </span>
            <h1 class="mt-5 text-2xl sm:text-3xl font-bold leading-snug text-white">
              Điều phối hồ sơ Thư tín dụng nhập khẩu minh bạch và chính xác
            </h1>
            <p class="mt-3 text-sm text-teal-100/90 leading-relaxed">
              Kết nối liền mạch 5 vai trò nghiệp vụ từ doanh nghiệp đề nghị mở L/C, Trade Ops, Tín dụng đến Cấp quản lý phê duyệt và Quản trị hệ thống.
            </p>
          </div>
        </div>

        <div class="relative z-10 mt-10 pt-8 border-t border-white/15 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div class="rounded-lg bg-white/10 border border-white/15 p-3.5">
            <p class="font-semibold text-white">Chuẩn lược đồ 19 bảng</p>
            <p class="mt-1 text-teal-100/80">Ánh xạ dữ liệu trực tiếp sang PostgreSQL và tài liệu bàn giao Backend.</p>
          </div>
          <div class="rounded-lg bg-white/10 border border-white/15 p-3.5">
            <p class="font-semibold text-white">Phân tách 5 Actor độc lập</p>
            <p class="mt-1 text-teal-100/80">Mỗi vai trò có không gian làm việc, menu và quyền thao tác riêng biệt.</p>
          </div>
        </div>
      </section>

      <!-- Right Form Panel -->
      <main id="main-content" tabindex="-1" class="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div class="w-full max-w-lg ds-card p-6 sm:p-8">
          <div class="mb-6">
            <h2 class="text-xl font-bold text-ink">Đăng nhập hệ thống IS063</h2>
            <p class="mt-1 text-sm text-ink-secondary">
              Chọn vai trò kiểm thử bên dưới hoặc nhập thông tin tài khoản để truy cập phân hệ tương ứng.
            </p>
          </div>

          <!-- Role Quick Selector -->
          <div class="mb-6">
            <p class="ds-label">Chọn nhanh vai trò kiểm thử (Mock Login)</p>
            <div id="actor-selector" class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              ${ACTOR_LIST.map((actor) => {
                const isActive = actor.code === selectedActor;
                return `
                  <button
                    type="button"
                    data-actor-btn="${escapeHtml(actor.code)}"
                    class="text-left px-3 py-2.5 rounded-lg border transition-colors ${
                      isActive
                        ? 'border-primary bg-primary-soft text-primary'
                        : 'border-line bg-surface hover:bg-surface-subtle text-ink'
                    }"
                  >
                    <p class="text-xs font-bold">${escapeHtml(actor.label)}</p>
                    <p class="text-[11px] text-ink-muted truncate mt-0.5">${escapeHtml(actor.dbSource)}</p>
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <!-- Login Error Banner -->
          <div id="login-error-banner" class="hidden mb-4 rounded-lg border border-status-error-border bg-status-error-bg px-4 py-3 text-xs text-status-error" role="alert"></div>

          <form id="login-form" novalidate class="space-y-4">
            <div>
              <label for="login-username" class="ds-label">Email / Tên đăng nhập</label>
              <input
                id="login-username"
                name="username"
                type="email"
                autocomplete="username"
                spellcheck="false"
                value="${escapeHtml(formState.username)}"
                placeholder="name@bank-is063.vn…"
                class="ds-input"
              />
              <p id="error-username" class="ds-field-error hidden"></p>
            </div>

            <div>
              <label for="login-password" class="ds-label">Mật khẩu</label>
              <input
                id="login-password"
                name="password"
                type="password"
                autocomplete="current-password"
                value="${escapeHtml(formState.password)}"
                placeholder="Nhập tối thiểu 6 ký tự…"
                class="ds-input"
              />
              <p id="error-password" class="ds-field-error hidden"></p>
            </div>

            <div class="rounded-lg border border-line bg-surface-subtle p-3">
              <label for="login-sim-mode" class="block text-xs font-semibold text-ink-secondary mb-1.5">
                Mô phỏng phản hồi API (Dành cho QA kiểm thử trạng thái)
              </label>
              <select id="login-sim-mode" class="ds-select h-9 text-xs">
                <option value="">Bình thường (200 OK – Đăng nhập thành công)</option>
                <option value="NETWORK_ERROR">Mô phỏng mất kết nối mạng (Network Error)</option>
                <option value="SERVER_500">Mô phỏng lỗi máy chủ (HTTP 500)</option>
              </select>
            </div>

            <button type="submit" id="btn-login-submit" class="ds-btn ds-btn-primary ds-btn-lg w-full">
              ${iconSvg('lock', 'w-4 h-4')}
              <span>Đăng nhập với vai trò đã chọn</span>
            </button>
          </form>

          <p class="mt-5 text-[11px] text-ink-muted leading-relaxed">
            Lưu ý nghiệp vụ: Lược đồ PostgreSQL hiện tại chưa có bảng <span class="font-mono" translate="no">TAIKHOAN</span>.
            Chức năng đăng nhập này chỉ là Mock Login ở tầng Frontend để kiểm thử luồng 5 Actor.
          </p>
        </div>
      </main>
    </div>
  `;

  const usernameInput = document.getElementById('login-username');
  const passwordInput = document.getElementById('login-password');
  const simSelect = document.getElementById('login-sim-mode');
  const submitBtn = document.getElementById('btn-login-submit');
  const errorBanner = document.getElementById('login-error-banner');
  const errUsername = document.getElementById('error-username');
  const errPassword = document.getElementById('error-password');

  const clearErrors = () => {
    errorBanner.classList.add('hidden');
    errorBanner.textContent = '';
    [usernameInput, passwordInput].forEach((el) => el?.removeAttribute('aria-invalid'));
    [errUsername, errPassword].forEach((el) => {
      if (!el) return;
      el.classList.add('hidden');
      el.textContent = '';
    });
  };

  const applyFieldErrors = (details = []) => {
    let firstInvalid = null;
    details.forEach((d) => {
      if (d.field === 'username' && usernameInput && errUsername) {
        usernameInput.setAttribute('aria-invalid', 'true');
        errUsername.textContent = d.message;
        errUsername.classList.remove('hidden');
        firstInvalid = firstInvalid || usernameInput;
      }
      if (d.field === 'password' && passwordInput && errPassword) {
        passwordInput.setAttribute('aria-invalid', 'true');
        errPassword.textContent = d.message;
        errPassword.classList.remove('hidden');
        firstInvalid = firstInvalid || passwordInput;
      }
    });
    firstInvalid?.focus();
  };

  document.querySelectorAll('[data-actor-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedActor = btn.getAttribute('data-actor-btn');
      const acc = getDefaultAccount(selectedActor);
      if (usernameInput) usernameInput.value = acc.username;
      clearErrors();

      document.querySelectorAll('[data-actor-btn]').forEach((b) => {
        const code = b.getAttribute('data-actor-btn');
        if (code === selectedActor) {
          b.className = 'text-left px-3 py-2.5 rounded-lg border transition-colors border-primary bg-primary-soft text-primary';
        } else {
          b.className = 'text-left px-3 py-2.5 rounded-lg border transition-colors border-line bg-surface hover:bg-surface-subtle text-ink';
        }
      });
    });
  });

  simSelect?.addEventListener('change', (e) => {
    simulateMode = e.target.value;
  });

  document.getElementById('login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    clearErrors();
    isSubmitting = true;
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<span>Đang xác thực…</span>`;

    try {
      const response = await login(
        {
          username: usernameInput?.value || '',
          password: passwordInput?.value || '',
          actorCode: selectedActor,
        },
        { simulateMode }
      );

      showToast({
        type: 'success',
        title: 'Đăng nhập thành công',
        message: `Đang chuyển đến không gian ${ACTORS[selectedActor].label}.`,
      });
      onLoginSuccess(response.data);
    } catch (err) {
      if (err.payload?.error?.code === 'VALIDATION_ERROR') {
        applyFieldErrors(err.payload.error.details);
        errorBanner.textContent = err.payload.message;
        errorBanner.classList.remove('hidden');
      } else {
        errorBanner.textContent = err.message || 'Không thể đăng nhập. Vui lòng thử lại.';
        errorBanner.classList.remove('hidden');
        showToast({
          type: 'error',
          title: 'Đăng nhập không thành công',
          message: err.message || 'Vui lòng kiểm tra kết nối và thử lại.',
        });
      }
    } finally {
      isSubmitting = false;
      submitBtn.disabled = false;
      submitBtn.innerHTML = `${iconSvg('lock', 'w-4 h-4')}<span>Đăng nhập với vai trò đã chọn</span>`;
    }
  });
}
