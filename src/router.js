import { ACTOR_CODES, ACTOR_LIST, ACTORS, IS_DEMO_MODE } from './constants/actors.js';
import { bindLayoutEvents, renderAppLayout } from './components/layout.js';
import { closeDialogWithTransition, openConfirmModal } from './components/modal.js';
import { showToast } from './components/toast.js';
import { mountActorDashboard } from './pages/actor-dashboards.page.js';
import { bindDesignSystemEvents, renderDesignSystemPage } from './pages/design-system.page.js';
import { mountLcApplicationPage } from './pages/lc-application.page.js';
import { mountLcWorkflowPage } from './pages/lc-workflow.page.js';
import { mountAdminOperationsPage } from './pages/admin-operations.page.js';
import { renderLoginPage } from './pages/login.page.js';
import { renderStagePlaceholderPage } from './pages/stage-placeholder.page.js';
import { getStoredSession, login, logout, MOCK_ACCOUNTS } from './services/auth.service.js';
import { escapeHtml } from './utils/format.js';

let lastRenderedRoutePath = null;
let activeRenderToken = 0;
const routeScrollPositions = new Map();

export function navigate(path) {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (window.location.hash !== `#${normalized}`) {
    window.location.hash = `#${normalized}`;
  } else {
    renderCurrentRoute();
  }
}

function getHashPath() {
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw) return '/';
  return raw.startsWith('/') ? raw : `/${raw}`;
}

function restoreRoutePosition(path) {
  const root = document.documentElement;
  const previousBehavior = root.style.scrollBehavior;
  root.style.scrollBehavior = 'auto';
  window.scrollTo(0, routeScrollPositions.get(path) || 0);
  root.style.scrollBehavior = previousBehavior;
}

function openSwitchActorModal(currentSession) {
  if (!IS_DEMO_MODE) return;
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const dialog = document.createElement('dialog');
  dialog.className = 'ds-modal';
  dialog.setAttribute('aria-labelledby', 'switch-actor-title');

  dialog.innerHTML = `
    <div class="p-6">
      <h2 id="switch-actor-title" class="text-base font-bold text-ink">Chuyển vai trò làm việc</h2>
      <p class="mt-1 text-xs text-ink-secondary">
        Chọn một trong các phân hệ nghiệp vụ để chuyển sang không gian làm việc tương ứng.
      </p>
      <div class="mt-4 space-y-2">
        ${ACTOR_LIST.map((actor) => {
          const isCurrent = actor.code === currentSession.user.actorCode;
          return `
            <button
              type="button"
              data-switch-code="${escapeHtml(actor.code)}"
              class="w-full text-left px-3.5 py-3 rounded-lg border transition-colors flex items-center justify-between gap-3 ${
                isCurrent
                  ? 'border-primary bg-primary-soft text-primary'
                  : 'border-line bg-surface hover:bg-surface-subtle text-ink'
              }"
            >
              <div class="min-w-0">
                <p class="text-sm font-semibold">${escapeHtml(actor.label)}</p>
                <p class="text-xs text-ink-secondary truncate">${escapeHtml(actor.description)}</p>
              </div>
              <span class="ds-badge ${actor.badgeClass} shrink-0">${isCurrent ? 'Đang dùng' : 'Chọn'}</span>
            </button>
          `;
        }).join('')}
      </div>
      <div class="mt-5 flex justify-end">
        <button type="button" data-switch-close class="ds-btn ds-btn-secondary ds-btn-sm">Đóng</button>
      </div>
    </div>
  `;

  modalRoot.appendChild(dialog);
  const cleanup = () => closeDialogWithTransition(dialog);

  dialog.querySelector('[data-switch-close]')?.addEventListener('click', cleanup);
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    cleanup();
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) cleanup();
  });

  dialog.querySelectorAll('[data-switch-code]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const code = btn.getAttribute('data-switch-code');
      if (!code || code === currentSession.user.actorCode) {
        cleanup();
        return;
      }
      const targetAcc = MOCK_ACCOUNTS.find((a) => a.actorCode === code);
      if (!targetAcc) return;
      try {
        const res = await login({
          username: targetAcc.username,
          password: 'Password@123',
          actorCode: code,
        });
        cleanup();
        showToast({
          type: 'success',
          title: 'Đã chuyển vai trò',
          message: `Đang làm việc với tư cách ${ACTORS[code].label}.`,
        });
        navigate(ACTORS[code].defaultRoute);
      } catch (err) {
        showToast({ type: 'error', title: 'Không thể chuyển vai trò', message: err.message });
      }
    });
  });

  dialog.showModal();
}

function handleLogout() {
  openConfirmModal({
    title: 'Xác nhận đăng xuất',
    description: 'Bạn có muốn kết thúc phiên làm việc hiện tại và quay về trang đăng nhập?',
    confirmLabel: 'Đăng xuất',
    variant: 'danger',
    onConfirm: async () => {
      await logout();
      showToast({ type: 'info', title: 'Đã đăng xuất', message: 'Phiên làm việc đã kết thúc.' });
      navigate('/login');
    },
  });
}

function findMenuRouteAcrossActors(path) {
  for (const actor of ACTOR_LIST) {
    const found = actor.menu.find((m) => m.path === path);
    if (found) return { actorCode: actor.code, menuItem: found };
  }
  return null;
}

const STATIC_ROUTES = {
  '/customer/lc': { actorCode: ACTOR_CODES.CUSTOMER, screen: 'application-list', label: 'Danh sách hồ sơ L/C' },
  '/trade-ops/applications': { actorCode: ACTOR_CODES.TRADE_OPS, screen: 'application-list', label: 'Danh sách hồ sơ L/C' },
  '/credit/applications': { actorCode: ACTOR_CODES.CREDIT, screen: 'application-list', label: 'Danh sách hồ sơ L/C' },
  '/manager/applications': { actorCode: ACTOR_CODES.MANAGER, screen: 'application-list', label: 'Danh sách hồ sơ L/C' },
  '/admin/applications': { actorCode: ACTOR_CODES.ADMIN, screen: 'application-list', label: 'Danh sách hồ sơ L/C' },
  '/customer/lc/create': { actorCode: ACTOR_CODES.CUSTOMER, screen: 'create-request', label: 'Tạo yêu cầu mở L/C' },
  '/customer/documents': { actorCode: ACTOR_CODES.CUSTOMER, screen: 'documents', label: 'Chứng từ & bổ sung' },
  '/customer/notifications': { actorCode: ACTOR_CODES.CUSTOMER, screen: 'notifications', label: 'Trung tâm thông báo' },
  '/customer/search': { actorCode: ACTOR_CODES.CUSTOMER, screen: 'search', label: 'Tra cứu hồ sơ' },
  '/trade-ops/intake': { actorCode: ACTOR_CODES.TRADE_OPS, screen: 'intake-list', label: 'Hàng đợi tiếp nhận hồ sơ' },
  '/trade-ops/supplements': { actorCode: ACTOR_CODES.TRADE_OPS, screen: 'supplement-list', label: 'Yêu cầu bổ sung' },
  '/trade-ops/issuance': { actorCode: ACTOR_CODES.TRADE_OPS, screen: 'issuance-list', label: 'Ký quỹ, phí & phát hành L/C' },
  '/trade-ops/history': { actorCode: ACTOR_CODES.TRADE_OPS, screen: 'search', label: 'Tra cứu & Lịch sử' },
  '/trade-ops/notifications': { actorCode: ACTOR_CODES.TRADE_OPS, screen: 'notifications', label: 'Trung tâm thông báo' },
  '/credit/appraisal': { actorCode: ACTOR_CODES.CREDIT, screen: 'assessment-list', label: 'Thẩm định hạn mức & ký quỹ' },
  '/credit/proposals': { actorCode: ACTOR_CODES.CREDIT, screen: 'proposal-list', label: 'Lập đề xuất mở L/C' },
  '/credit/limits': { actorCode: ACTOR_CODES.CREDIT, screen: 'credit-limits', label: 'Quản lý hạn mức tín dụng' },
  '/credit/notifications': { actorCode: ACTOR_CODES.CREDIT, screen: 'notifications', label: 'Trung tâm thông báo' },
  '/manager/approvals': { actorCode: ACTOR_CODES.MANAGER, screen: 'approval-list', label: 'Danh sách chờ phê duyệt' },
  '/manager/reports': { actorCode: ACTOR_CODES.MANAGER, screen: 'reports', label: 'Báo cáo & Thống kê' },
  '/manager/search': { actorCode: ACTOR_CODES.MANAGER, screen: 'search', label: 'Tra cứu hồ sơ' },
  '/manager/notifications': { actorCode: ACTOR_CODES.MANAGER, screen: 'notifications', label: 'Trung tâm thông báo' },
  '/admin/employees': { actorCode: ACTOR_CODES.ADMIN, screen: 'admin-employees', label: 'Quản lý nhân viên' },
  '/admin/organization': { actorCode: ACTOR_CODES.ADMIN, screen: 'admin-organization', label: 'Bộ phận & Vai trò' },
  '/admin/master-data': { actorCode: ACTOR_CODES.ADMIN, screen: 'admin-master-data', label: 'Danh mục nghiệp vụ' },
  '/admin/parties': { actorCode: ACTOR_CODES.ADMIN, screen: 'admin-parties', label: 'Khách hàng & ngân hàng' },
  '/admin/audit-logs': { actorCode: ACTOR_CODES.ADMIN, screen: 'audit-logs', label: 'Tra cứu & Lịch sử xử lý' },
  '/admin/search': { actorCode: ACTOR_CODES.ADMIN, screen: 'search', label: 'Tra cứu hồ sơ' },
  '/admin/reports': { actorCode: ACTOR_CODES.ADMIN, screen: 'reports', label: 'Báo cáo & Thống kê' },
  '/admin/notifications': { actorCode: ACTOR_CODES.ADMIN, screen: 'notifications', label: 'Trung tâm thông báo' },
};

function resolveApplicationRoute(path) {
  if (STATIC_ROUTES[path]) {
    const config = STATIC_ROUTES[path];
    return { ...config, path, menuItem: { label: config.label } };
  }
  const patterns = [
    [/^\/customer\/lc\/([^/]+)\/edit$/, ACTOR_CODES.CUSTOMER, 'edit-request', 'Chỉnh sửa hồ sơ'],
    [/^\/customer\/lc\/([^/]+)\/documents$/, ACTOR_CODES.CUSTOMER, 'documents', 'Chứng từ & bổ sung'],
    [/^\/customer\/lc\/([^/]+)$/, ACTOR_CODES.CUSTOMER, 'application-detail', 'Chi tiết hồ sơ'],
    [/^\/trade-ops\/lc\/([^/]+)$/, ACTOR_CODES.TRADE_OPS, 'application-detail', 'Chi tiết hồ sơ'],
    [/^\/trade-ops\/lc\/([^/]+)\/check$/, ACTOR_CODES.TRADE_OPS, 'document-check', 'Kiểm tra hồ sơ và chứng từ'],
    [/^\/trade-ops\/lc\/([^/]+)\/documents$/, ACTOR_CODES.TRADE_OPS, 'documents', 'Chứng từ hồ sơ'],
    [/^\/trade-ops\/lc\/([^/]+)\/assessment$/, ACTOR_CODES.TRADE_OPS, 'opening-assessment', 'Thẩm định điều kiện mở L/C'],
    [/^\/trade-ops\/lc\/([^/]+)\/payments$/, ACTOR_CODES.TRADE_OPS, 'payments', 'Ký quỹ và phí mở L/C'],
    [/^\/trade-ops\/lc\/([^/]+)\/draft$/, ACTOR_CODES.TRADE_OPS, 'letter-draft', 'Soạn nội dung thư tín dụng'],
    [/^\/trade-ops\/lc\/([^/]+)\/issue$/, ACTOR_CODES.TRADE_OPS, 'issuance', 'Kiểm tra cuối và phát hành L/C'],
    [/^\/credit\/lc\/([^/]+)\/assessment$/, ACTOR_CODES.CREDIT, 'opening-assessment', 'Thẩm định điều kiện mở L/C'],
    [/^\/credit\/lc\/([^/]+)\/proposal$/, ACTOR_CODES.CREDIT, 'proposal', 'Lập đề xuất mở L/C'],
    [/^\/credit\/lc\/([^/]+)$/, ACTOR_CODES.CREDIT, 'application-detail', 'Chi tiết hồ sơ'],
    [/^\/manager\/lc\/([^/]+)$/, ACTOR_CODES.MANAGER, 'application-detail', 'Chi tiết hồ sơ'],
    [/^\/admin\/lc\/([^/]+)$/, ACTOR_CODES.ADMIN, 'application-detail', 'Chi tiết hồ sơ'],
    [/^\/manager\/approvals\/([^/]+)$/, ACTOR_CODES.MANAGER, 'approval', 'Phê duyệt hồ sơ'],
  ];
  for (const [pattern, actorCode, screen, label] of patterns) {
    const match = path.match(pattern);
    if (match) return { actorCode, screen, label, requestId: decodeURIComponent(match[1]), path, menuItem: { label } };
  }
  const menuRoute = findMenuRouteAcrossActors(path);
  return menuRoute ? { ...menuRoute, path, menuItem: menuRoute.menuItem } : null;
}

export async function renderCurrentRoute() {
  const renderToken = ++activeRenderToken;
  const path = getHashPath();
  const session = getStoredSession();

  if (!session) {
    lastRenderedRoutePath = null;
    routeScrollPositions.clear();
    if (path !== '/login') {
      navigate('/login');
      return;
    }
    renderLoginPage({
      onLoginSuccess: (newSession) => {
        const target = ACTORS[newSession.user.actorCode]?.defaultRoute || '/customer/dashboard';
        navigate(target);
      },
    });
    return;
  }

  const currentActor = ACTORS[session.user.actorCode];
  if (!currentActor) {
    await logout();
    navigate('/login');
    return;
  }

  if (path === '/' || path === '/login') {
    navigate(currentActor.defaultRoute);
    return;
  }

  const app = document.getElementById('app');
  if (!app) return;

  const renderShell = ({ breadcrumbs, pageTitle, pageSubtitle, pageActionsHtml, contentHtml }) => {
    if (
      renderToken !== activeRenderToken ||
      getHashPath() !== path ||
      getStoredSession()?.user.actorCode !== session.user.actorCode
    ) {
      return;
    }

    const markup = renderAppLayout({
      session,
      currentPath: path,
      breadcrumbs,
      pageTitle,
      pageSubtitle,
      pageActionsHtml,
      contentHtml,
    });
    const template = document.createElement('template');
    template.innerHTML = markup;
    const nextShell = template.content.firstElementChild;
    const nextMain = nextShell?.querySelector('#main-content');
    const currentShell = app.firstElementChild;
    const currentMain = currentShell?.querySelector('#main-content');
    const canKeepShell =
      currentShell?.dataset.actorCode === session.user.actorCode && currentMain && nextMain;
    const routeChanged = lastRenderedRoutePath !== path;
    const loadingStatus = nextMain?.querySelector('[role="status"]')?.textContent || '';
    if (!routeChanged && currentMain && loadingStatus.includes('Đang tải')) return;

    if (routeChanged && lastRenderedRoutePath) {
      routeScrollPositions.set(lastRenderedRoutePath, window.scrollY);
    }

    if (canKeepShell) {
      const updateMain = () => {
        const activeElement = document.activeElement instanceof HTMLElement && currentMain.contains(document.activeElement)
          ? document.activeElement
          : null;
        const activeId = activeElement?.id;
        const activeName = activeElement?.getAttribute('name');
        const selectionStart =
          activeElement instanceof HTMLInputElement &&
          ['text', 'search', 'tel', 'url', 'password'].includes(activeElement.type)
            ? activeElement.selectionStart
            : null;
        const selectionEnd =
          activeElement instanceof HTMLInputElement &&
          ['text', 'search', 'tel', 'url', 'password'].includes(activeElement.type)
            ? activeElement.selectionEnd
            : null;
        const mainWasFocused = document.activeElement === currentMain;
        currentMain.replaceWith(nextMain);
        currentShell.querySelectorAll('.sidebar-nav-link[aria-current="page"]').forEach((link) => {
          link.removeAttribute('aria-current');
        });
        currentShell.querySelectorAll('.sidebar-nav-link').forEach((link) => {
          const routePath = link.getAttribute('href')?.replace(/^#/, '');
          if (routePath && (routePath === path || path.startsWith(`${routePath}/`))) {
            link.setAttribute('aria-current', 'page');
          }
        });
        if (routeChanged) {
          window.requestAnimationFrame(() => {
            restoreRoutePosition(path);
            document.getElementById('main-content')?.focus({ preventScroll: true });
          });
        } else if (mainWasFocused) {
          nextMain.focus({ preventScroll: true });
        } else if (activeId || activeName) {
          const replacementFocus = activeId
            ? Array.from(nextMain.querySelectorAll('[id]')).find((element) => element.id === activeId)
            : Array.from(nextMain.querySelectorAll('[name]')).find((element) => element.getAttribute('name') === activeName);
          replacementFocus?.focus({ preventScroll: true });
          if (
            replacementFocus instanceof HTMLInputElement &&
            typeof selectionStart === 'number' &&
            typeof selectionEnd === 'number'
          ) {
            replacementFocus.setSelectionRange(selectionStart, selectionEnd);
          }
        }
      };

      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      // Page mounts query and bind the replacement DOM as soon as renderShell returns.
      updateMain();
      if (routeChanged && !reducedMotion) nextMain.classList.add('route-transition-enter');
    } else {
      app.replaceChildren(nextShell);
      bindLayoutEvents({
        onLogout: handleLogout,
        onSwitchActor: () => openSwitchActorModal(session),
      });
      if (routeChanged && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        nextMain?.classList.add('route-transition-enter');
      }
      if (routeChanged) {
        window.requestAnimationFrame(() => {
          restoreRoutePosition(path);
          document.getElementById('main-content')?.focus({ preventScroll: true });
        });
      }
    }
    lastRenderedRoutePath = path;
  };

  if (path === '/design-system') {
    renderShell({
      breadcrumbs: [{ label: currentActor.shortLabel, path: currentActor.defaultRoute }, { label: 'Design System' }],
      pageTitle: 'Design System IS063',
      pageSubtitle: 'Bộ quy chuẩn màu sắc Mineral Teal & Signal Transit, typography, nút bấm, badge và trạng thái giao diện.',
      contentHtml: renderDesignSystemPage(),
    });
    bindDesignSystemEvents();
    return;
  }

  // Kiểm tra quyền hiển thị theo Actor (UI Guard - Backend vẫn phải kiểm tra ở server)
  const routeMatch = resolveApplicationRoute(path);
  if (!routeMatch) {
    renderShell({
      breadcrumbs: [{ label: currentActor.shortLabel, path: currentActor.defaultRoute }, { label: 'Không tìm thấy' }],
      pageTitle: 'Không tìm thấy màn hình',
      pageSubtitle: `Đường dẫn "${path}" không tồn tại trong hệ thống.`,
      contentHtml: `
        <div class="ds-card p-6 max-w-xl">
          <p class="text-sm text-ink-secondary">Vui lòng quay lại trang tổng quan theo vai trò của bạn.</p>
          <a href="#${escapeHtml(currentActor.defaultRoute)}" class="ds-btn ds-btn-primary ds-btn-sm mt-4">Về trang tổng quan</a>
        </div>
      `,
    });
    return;
  }

  if (routeMatch.actorCode !== session.user.actorCode) {
    renderShell({
      breadcrumbs: [{ label: currentActor.shortLabel, path: currentActor.defaultRoute }, { label: 'Không đủ quyền truy cập' }],
      pageTitle: 'Bạn không có quyền truy cập màn hình này',
      pageSubtitle: `Vai trò hiện tại (${currentActor.label}) không được phép truy cập phân hệ của ${ACTORS[routeMatch.actorCode].label}.`,
      contentHtml: `
        <div class="ds-card p-6 max-w-xl border-status-error-border bg-status-error-bg">
          <p class="text-sm text-ink">
            Mỗi vai trò nghiệp vụ được phân tách quyền truy cập riêng biệt. Vui lòng quay lại không gian làm việc của bạn.
          </p>
          <a href="#${escapeHtml(currentActor.defaultRoute)}" class="ds-btn ds-btn-primary ds-btn-sm mt-4">Quay về Dashboard của tôi</a>
        </div>
      `,
    });
    return;
  }

  if (path === currentActor.defaultRoute) {
    await mountActorDashboard({ session, renderShell });
    return;
  }

  const routeContext = { session, renderShell, route: routeMatch };
  const applicationScreens = ['application-list', 'create-request', 'edit-request', 'application-detail', 'documents'];
  const workflowScreens = ['intake-list', 'supplement-list', 'assessment-list', 'proposal-list', 'issuance-list', 'document-check', 'opening-assessment', 'proposal', 'approval-list', 'approval', 'payments', 'letter-draft', 'issuance'];
  const adminScreens = ['admin-employees', 'admin-organization', 'admin-master-data', 'admin-parties', 'credit-limits', 'reports', 'search', 'notifications', 'audit-logs'];
  const isApplicationScreen = applicationScreens.includes(routeMatch.screen);
  const isWorkflowScreen = workflowScreens.includes(routeMatch.screen);
  const isAdminScreen = adminScreens.includes(routeMatch.screen);
  if (isApplicationScreen || isWorkflowScreen || isAdminScreen) {
    renderShell({
      breadcrumbs: [{ label: currentActor.shortLabel, path: currentActor.defaultRoute }, { label: routeMatch.label || routeMatch.menuItem.label }],
      pageTitle: routeMatch.label || routeMatch.menuItem.label,
      contentHtml: '<div class="ds-card p-5" role="status">Đang tải dữ liệu…</div>',
    });
    try {
      if (isApplicationScreen) await mountLcApplicationPage(routeContext);
      else if (isWorkflowScreen) await mountLcWorkflowPage(routeContext);
      else await mountAdminOperationsPage(routeContext);
    } catch (error) {
      if (renderToken !== activeRenderToken) return;
      renderShell({
        breadcrumbs: [{ label: currentActor.shortLabel, path: currentActor.defaultRoute }, { label: routeMatch.label || routeMatch.menuItem.label }],
        pageTitle: 'Không thể tải nội dung',
        contentHtml: `<section class="ds-card p-5 border-status-error-border" role="alert"><p class="text-sm font-semibold text-ink">Yêu cầu không thành công</p><p class="mt-2 text-sm text-status-error">${escapeHtml(error.message || 'Đã xảy ra lỗi hệ thống.')}</p><button id="route-retry" type="button" class="ds-btn ds-btn-secondary ds-btn-sm mt-4">Thử lại</button></section>`,
      });
      document.getElementById('route-retry')?.addEventListener('click', renderCurrentRoute);
    }
    return;
  }

  renderShell({
    breadcrumbs: [
      { label: currentActor.shortLabel, path: currentActor.defaultRoute },
      { label: routeMatch.menuItem.label },
    ],
    pageTitle: routeMatch.menuItem.label,
    pageSubtitle: `Mã màn hình: ${routeMatch.menuItem.id} • Vai trò: ${currentActor.label}`,
    contentHtml: renderStagePlaceholderPage({
      actorCode: routeMatch.actorCode,
      menuItem: routeMatch.menuItem,
    }),
  });
}

export function initRouter() {
  window.addEventListener('hashchange', () => {
    renderCurrentRoute();
  });
  renderCurrentRoute();
}
