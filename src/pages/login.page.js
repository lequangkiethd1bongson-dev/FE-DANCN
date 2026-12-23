import { ACTOR_CODES, ACTOR_LIST, ACTORS, IS_DEMO_MODE } from '../constants/actors.js';
import { MOCK_ACCOUNTS, login } from '../services/auth.service.js';
import { showToast } from '../components/toast.js';
import { escapeHtml } from '../utils/format.js';
import { iconSvg } from '../utils/icons.js';

/**
 * Màn hình SCR-01: Đăng nhập cổng giao dịch Thư tín dụng (L/C).
 */
export function renderLoginPage({ onLoginSuccess }) {
  const app = document.getElementById('app');
  if (!app) return;

  let selectedActor = ACTOR_CODES.CUSTOMER;
  let simulateMode = '';
  let isSubmitting = false;

  const getDefaultAccount = (actorCode) =>
    MOCK_ACCOUNTS.find((a) => a.actorCode === actorCode) || { username: '' };

  const formState = {
    username: IS_DEMO_MODE ? getDefaultAccount(selectedActor).username : '',
    password: IS_DEMO_MODE ? 'Password@123' : '',
  };

  app.innerHTML = `
    <div class="min-h-screen bg-canvas flex flex-col lg:flex-row">
      <!-- Left Institutional Banking Panel -->
      <section class="login-hero-panel lg:w-[46%] text-white p-8 sm:p-12 flex flex-col justify-between relative overflow-hidden">
        <div class="login-hero-grid absolute inset-0 pointer-events-none" aria-hidden="true"></div>

        <div class="relative z-10">
          <div class="inline-flex items-center gap-3">
            <div class="w-11 h-11 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shadow-sm" aria-hidden="true">
              ${iconSvg('globe', 'w-5 h-5 text-teal-100')}
            </div>
            <div>
              <p class="text-base font-bold tracking-tight text-white">IS063 TradeLC</p>
              <p class="text-xs text-teal-100/80">Ngân hàng Thương mại • Tài trợ Thương mại Quốc tế</p>
            </div>
          </div>

          <div class="mt-12 max-w-lg">
            <span class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-medium text-teal-50">
              <span class="w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true"></span>
              Cổng giao dịch Thư tín dụng Nhập khẩu
            </span>
            <h1 class="mt-5 text-2xl sm:text-3xl lg:text-[2rem] font-bold leading-snug text-white">
              Quản lý hồ sơ mở L/C nhập khẩu tập trung, minh bạch và chuẩn xác
            </h1>
            <p class="mt-4 text-sm text-teal-50/85 leading-relaxed">
              Nền tảng nghiệp vụ hợp nhất giúp doanh nghiệp xuất nhập khẩu và các bộ phận ngân hàng phối hợp xuyên suốt từ khâu khởi tạo đề nghị, kiểm tra chứng từ đến phát hành thư tín dụng.
            </p>
          </div>
        </div>

        <div class="relative z-10 mt-10 space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            <div class="login-glass-card rounded-xl p-4">
              <div class="flex items-center gap-2 text-teal-100 font-semibold">
                ${iconSvg('shield-check', 'w-4 h-4 text-emerald-300')}
                <span>Quy trình kiểm soát đa cấp</span>
              </div>
              <p class="mt-1.5 text-teal-50/80 leading-relaxed">
                Phân tách rõ trách nhiệm giữa Doanh nghiệp, Thanh toán Quốc tế, Tín dụng và Ban Phê duyệt.
              </p>
            </div>
            <div class="login-glass-card rounded-xl p-4">
              <div class="flex items-center gap-2 text-teal-100 font-semibold">
                ${iconSvg('document', 'w-4 h-4 text-amber-300')}
                <span>Theo dõi chứng từ trực tuyến</span>
              </div>
              <p class="mt-1.5 text-teal-50/80 leading-relaxed">
                Cập nhật tiến độ kiểm tra chứng từ, yêu cầu bổ sung, ký quỹ và lịch sử xử lý theo thời gian thực.
              </p>
            </div>
          </div>

          <div class="pt-4 border-t border-white/15 flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] text-teal-100/80">
            <span>Chuẩn mực: <strong class="text-white font-semibold">UCP 600 · MT700</strong></span>
            <span>Ngoại tệ hỗ trợ: <strong class="text-white font-semibold">USD · EUR · VND · JPY</strong></span>
            <span>Dịch vụ trực tuyến: <strong class="text-white font-semibold">24/7</strong></span>
          </div>
        </div>
      </section>

      <!-- Right Login Card -->
      <main id="main-content" tabindex="-1" class="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div class="w-full max-w-[500px] ds-card p-6 sm:p-8 shadow-dropdown">
          <div class="mb-6">
            <h2 class="text-xl sm:text-2xl font-bold text-ink">Đăng nhập hệ thống</h2>
            <p class="mt-1.5 text-sm text-ink-secondary">
              Chọn phân hệ làm việc và nhập thông tin tài khoản để bắt đầu phiên giao dịch.
            </p>
          </div>

          <!-- Role Selector -->
          <div class="mb-6">
            <p class="ds-label mb-2">Vai trò truy cập</p>
            <div id="actor-selector" class="grid grid-cols-1 sm:grid-cols-2 gap-2" role="group" aria-label="Chọn vai trò truy cập">
              ${ACTOR_LIST.map((actor, index) => {
                const isActive = actor.code === selectedActor;
                const spanClass = index === ACTOR_LIST.length - 1 && ACTOR_LIST.length % 2 === 1 ? 'sm:col-span-2' : '';
                return `
                  <button
                    type="button"
                    data-actor-btn="${escapeHtml(actor.code)}"
                    aria-pressed="${isActive}"
                    class="ds-role-card ${spanClass}"
                  >
                    <div class="min-w-0">
                      <p class="text-xs font-bold text-ink truncate">${escapeHtml(actor.label)}</p>
                      <p class="text-[11px] text-ink-muted truncate mt-0.5">${escapeHtml(actor.roleSummary || actor.shortLabel)}</p>
                    </div>
                    <span class="w-2.5 h-2.5 rounded-full shrink-0 ${isActive ? 'bg-primary ring-4 ring-primary-soft' : 'bg-line-strong'}" aria-hidden="true"></span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          ${IS_DEMO_MODE ? `
          <div id="demo-account-hint" class="mb-5 rounded-lg border border-primary-border bg-primary-soft/60 px-3.5 py-2.5 text-xs text-ink">
            <div class="flex items-center justify-between gap-2">
              <span class="font-semibold text-primary">Tài khoản test nhanh (<span id="demo-hint-role">${escapeHtml(ACTORS[selectedActor]?.label || '')}</span>)</span>
              <span class="font-mono text-[11px] text-ink-secondary">Đã điền sẵn</span>
            </div>
            <p class="mt-1 text-ink-secondary">
              Email: <code id="demo-hint-email" class="font-mono font-semibold text-ink">${escapeHtml(formState.username)}</code>
              • Mật khẩu: <code class="font-mono font-semibold text-ink">Password@123</code>
            </p>
          </div>` : ''}

          <!-- Login Error Banner -->
          <div id="login-error-banner" class="hidden mb-4 rounded-lg border border-status-error-border bg-status-error-bg px-4 py-3 text-xs text-status-error" role="alert"></div>

          <form id="login-form" novalidate class="space-y-4">
            <div>
              <label for="login-username" class="ds-label">Email đăng nhập</label>
              <input
                id="login-username"
                name="username"
                type="email"
                autocomplete="username"
                spellcheck="false"
                value="${escapeHtml(formState.username)}"
                placeholder="name@company.vn…"
                class="ds-input"
              />
              <p id="error-username" class="ds-field-error hidden"></p>
            </div>

            <div>
              <label for="login-password" class="ds-label">Mật khẩu</label>
              <div class="relative">
                <input
                  id="login-password"
                  name="password"
                  type="password"
                  autocomplete="current-password"
                  value="${escapeHtml(formState.password)}"
                  placeholder="Nhập tối thiểu 6 ký tự…"
                  class="ds-input pr-11"
                />
                <button
                  type="button"
                  id="btn-toggle-password"
                  class="ds-btn ds-btn-ghost ds-btn-icon absolute right-1 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                  aria-label="Hiện mật khẩu"
                  aria-pressed="false"
                >
                  ${iconSvg('eye', 'w-4 h-4')}
                </button>
              </div>
              <p id="error-password" class="ds-field-error hidden"></p>
            </div>

            <button type="submit" id="btn-login-submit" class="ds-btn ds-btn-primary ds-btn-lg w-full mt-2">
              ${iconSvg('lock', 'w-4 h-4')}
              <span>Đăng nhập hệ thống</span>
            </button>
          </form>

          ${IS_DEMO_MODE ? `<!-- Collapsible Test Options for QA -->
          <details class="mt-6 pt-4 border-t border-line text-xs text-ink-secondary">
            <summary class="cursor-pointer select-none font-medium text-ink-muted hover:text-ink transition-colors">
              Tùy chọn kiểm thử kết nối
            </summary>
            <div class="mt-3 rounded-lg border border-line bg-surface-subtle p-3">
              <label for="login-sim-mode" class="block text-xs font-semibold text-ink-secondary mb-1.5">
                Trạng thái phản hồi máy chủ
              </label>
              <select id="login-sim-mode" class="ds-select h-9 text-xs">
                <option value="">Bình thường (Đăng nhập thành công)</option>
                <option value="NETWORK_ERROR">Mô phỏng mất kết nối mạng</option>
                <option value="SERVER_500">Mô phỏng lỗi máy chủ (500)</option>
              </select>
            </div>
          </details>` : ''}
        </div>
      </main>
    </div>
  `;

  const usernameInput = document.getElementById('login-username');
  const passwordInput = document.getElementById('login-password');
  const togglePwdBtn = document.getElementById('btn-toggle-password');
  const simSelect = document.getElementById('login-sim-mode');
  const submitBtn = document.getElementById('btn-login-submit');
  const errorBanner = document.getElementById('login-error-banner');
  const errUsername = document.getElementById('error-username');
  const errPassword = document.getElementById('error-password');

  togglePwdBtn?.addEventListener('click', () => {
    if (!passwordInput) return;
    const isHidden = passwordInput.type === 'password';
    passwordInput.type = isHidden ? 'text' : 'password';
    togglePwdBtn.setAttribute('aria-pressed', String(isHidden));
    togglePwdBtn.setAttribute('aria-label', isHidden ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
    togglePwdBtn.innerHTML = iconSvg(isHidden ? 'eyeOff' : 'eye', 'w-4 h-4');
  });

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
      if (IS_DEMO_MODE) {
        const acc = getDefaultAccount(selectedActor);
        if (usernameInput) usernameInput.value = acc.username;
        if (passwordInput) passwordInput.value = 'Password@123';
        const hintRole = document.getElementById('demo-hint-role');
        const hintEmail = document.getElementById('demo-hint-email');
        if (hintRole) hintRole.textContent = ACTORS[selectedActor]?.label || '';
        if (hintEmail) hintEmail.textContent = acc.username;
      }
      clearErrors();

      document.querySelectorAll('[data-actor-btn]').forEach((b) => {
        const active = b.getAttribute('data-actor-btn') === selectedActor;
        b.setAttribute('aria-pressed', String(active));
        const dot = b.querySelector('span[aria-hidden="true"]');
        if (dot) {
          dot.className = `w-2.5 h-2.5 rounded-full shrink-0 ${
            active ? 'bg-primary ring-4 ring-primary-soft' : 'bg-line-strong'
          }`;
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
    submitBtn.classList.add('is-loading');
    submitBtn.textContent = 'Đang xác thực…';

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
      submitBtn.classList.remove('is-loading');
      submitBtn.innerHTML = `${iconSvg('lock', 'w-4 h-4')}<span>Đăng nhập hệ thống</span>`;
    }
  });
}
