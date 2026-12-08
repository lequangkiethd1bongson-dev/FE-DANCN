import { ACTORS } from '../constants/actors.js';
import { escapeHtml } from '../utils/format.js';
import { iconSvg } from '../utils/icons.js';

let layoutEventsController;

function isNavRouteActive(currentPath, itemPath) {
  return currentPath === itemPath || currentPath.startsWith(`${itemPath}/`);
}

/**
 * Bố cục Banking Enterprise Dashboard dùng chung cho 5 Actor:
 * - Sidebar bên trái (responsive drawer trên mobile)
 * - Header phía trên
 * - Breadcrumb
 * - Vùng nội dung chính (#main-content)
 */
export function renderAppLayout({
  session,
  currentPath,
  breadcrumbs = [],
  pageTitle = '',
  pageSubtitle = '',
  pageActionsHtml = '',
  contentHtml = '',
}) {
  const actor = ACTORS[session.user.actorCode];
  const menuItems = actor ? actor.menu : [];
  const notificationsItem = menuItems.find((item) => item.path.includes('/notifications') && item.implemented);

  const renderNavLinks = () =>
    menuItems
      .map((item) => {
        const isCurrent = isNavRouteActive(currentPath, item.path);
        return `
          <a
            href="#${escapeHtml(item.path)}"
            class="sidebar-nav-link"
            aria-label="${escapeHtml(item.label)}"
            ${isCurrent ? 'aria-current="page"' : ''}
          >
            ${iconSvg(item.icon, 'w-4 h-4')}
            <span class="sidebar-link-label flex-1 truncate">${escapeHtml(item.label)}</span>
            ${
              !item.implemented
                ? `<span class="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-surface-subtle text-ink-muted border border-line" title="Chưa triển khai ở Giai đoạn 1">GĐ${item.stage}</span>`
                : ''
            }
          </a>
        `;
      })
      .join('');

  const breadcrumbHtml = breadcrumbs
    .map((crumb, idx) => {
      const isLast = idx === breadcrumbs.length - 1;
      if (isLast || !crumb.path) {
        return `<li class="text-xs font-semibold text-ink truncate" aria-current="page">${escapeHtml(crumb.label)}</li>`;
      }
      return `
        <li class="flex items-center gap-1.5 text-xs text-ink-secondary">
          <a href="#${escapeHtml(crumb.path)}" class="hover:text-primary transition-colors">${escapeHtml(crumb.label)}</a>
          <span class="text-ink-muted" aria-hidden="true">${iconSvg('chevronRight', 'w-3.5 h-3.5')}</span>
        </li>
      `;
    })
    .join('');

  return `
    <div class="app-layout min-h-screen flex bg-canvas" data-actor-code="${escapeHtml(session.user.actorCode)}">
      <!-- Mobile Drawer Backdrop -->
      <div id="sidebar-backdrop" class="sidebar-backdrop fixed inset-0 z-40 hidden lg:hidden" aria-hidden="true"></div>

      <!-- Sidebar -->
      <aside
        id="app-sidebar"
        aria-label="Điều hướng chính"
        aria-hidden="true"
        class="fixed lg:sticky top-0 left-0 z-50 h-screen w-[268px] shrink-0 bg-surface border-r border-line flex flex-col -translate-x-full lg:translate-x-0 transition-transform duration-200"
      >
        <!-- Brand Header -->
        <div class="sidebar-brand h-16 px-5 border-b border-line flex items-center justify-between gap-2">
          <a href="#${escapeHtml(actor.defaultRoute)}" class="flex items-center gap-2.5 min-w-0">
            <div class="w-9 h-9 rounded-lg bg-primary text-primary-foreground flex items-center justify-center font-mono font-semibold text-xs tracking-tight shrink-0" translate="no">
              IS063
            </div>
            <div class="sidebar-brand-copy min-w-0">
              <p class="text-sm font-bold text-ink truncate leading-tight">IS063 TradeLC</p>
              <p class="text-[11px] text-ink-muted truncate">Ngân hàng Thương mại</p>
            </div>
          </a>
          <button
            type="button"
            id="btn-toggle-sidebar"
            class="ds-btn ds-btn-ghost ds-btn-icon hidden lg:inline-flex"
            aria-label="Thu gọn thanh điều hướng"
            aria-expanded="true"
            title="Thu gọn thanh điều hướng"
          >
            ${iconSvg('chevronLeft', 'w-4 h-4')}
          </button>
          <button
            type="button"
            id="btn-close-sidebar"
            class="ds-btn ds-btn-ghost ds-btn-icon lg:hidden"
            aria-label="Đóng thanh điều hướng"
          >
            ${iconSvg('close', 'w-5 h-5')}
          </button>
        </div>

        <!-- Actor Persona Card -->
        <div id="sidebar-persona" class="sidebar-persona px-4 pt-4 pb-2">
          <div class="rounded-lg border border-line bg-surface-subtle p-3">
            <div class="flex items-center justify-between gap-2">
              <span class="ds-badge ${actor.badgeClass}">${escapeHtml(actor.shortLabel)}</span>
              <span class="font-mono text-[11px] text-ink-muted" translate="no">${escapeHtml(session.user.entityId)}</span>
            </div>
            <p class="mt-2 text-xs font-semibold text-ink truncate">${escapeHtml(session.user.displayName)}</p>
            <p class="text-[11px] text-ink-secondary truncate">${escapeHtml(session.user.orgName)}</p>
          </div>
        </div>

        <!-- Navigation Menu -->
        <nav class="flex-1 overflow-y-auto px-3 py-3 space-y-1">
          <p class="sidebar-group-label px-3 pb-1 text-[11px] font-semibold text-ink-muted">Chức năng nghiệp vụ</p>
          ${renderNavLinks()}

          <div class="pt-4 mt-4 border-t border-line space-y-1">
            <p class="sidebar-group-label px-3 pb-1 text-[11px] font-semibold text-ink-muted">Hệ thống & Chuẩn giao diện</p>
            <a
              href="#/design-system"
              class="sidebar-nav-link"
              aria-label="Design System IS063"
              ${currentPath === '/design-system' ? 'aria-current="page"' : ''}
            >
              ${iconSvg('palette', 'w-4 h-4')}
              <span class="sidebar-link-label flex-1 truncate">Design System IS063</span>
            </a>
          </div>
        </nav>

        <!-- Sidebar Footer -->
        <div class="p-3 border-t border-line space-y-2">
          <button
            type="button"
            id="btn-switch-actor"
            class="ds-btn ds-btn-secondary ds-btn-sm w-full justify-start"
            aria-label="Đổi vai trò kiểm thử"
            title="Đổi vai trò kiểm thử"
          >
            ${iconSvg('swap', 'w-4 h-4 text-primary')}
            <span class="sidebar-action-label">Đổi vai trò kiểm thử</span>
          </button>
        </div>
      </aside>

      <!-- Main Column -->
      <div class="flex-1 min-w-0 flex flex-col">
        <!-- Top Header -->
        <header class="sticky top-0 z-30 h-16 bg-surface border-b border-line px-4 sm:px-6 flex items-center justify-between gap-4">
          <div class="flex items-center gap-3 min-w-0">
            <button
              type="button"
              id="btn-open-sidebar"
              class="ds-btn ds-btn-ghost ds-btn-icon lg:hidden"
              aria-label="Mở thanh điều hướng"
              aria-controls="app-sidebar"
              aria-expanded="false"
            >
              ${iconSvg('menu', 'w-5 h-5')}
            </button>
            <div class="min-w-0">
              <p class="text-xs font-medium text-ink-muted truncate">Hệ thống Quản lý Hồ sơ Mở L/C Nhập khẩu</p>
              <p class="text-sm font-semibold text-ink truncate">${escapeHtml(actor.label)}</p>
            </div>
          </div>

          <div class="flex items-center gap-2 sm:gap-3">
            <div class="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full border border-line bg-surface-subtle text-xs text-ink-secondary">
              <span class="w-2 h-2 rounded-full bg-status-success" aria-hidden="true"></span>
              <span>Chế độ Mock Data (Giai đoạn 1)</span>
            </div>
            ${
              notificationsItem
                ? `<a href="#${escapeHtml(notificationsItem.path)}" class="ds-btn ds-btn-ghost ds-btn-icon" aria-label="Trung tâm thông báo" title="Trung tâm thông báo">${iconSvg('bell', 'w-5 h-5')}</a>`
                : ''
            }
            <div class="relative">
              <button
                type="button"
                id="btn-account-menu"
                class="ds-btn ds-btn-ghost h-10 gap-2 px-2"
                aria-label="Tài khoản ${escapeHtml(session.user.displayName)}"
                aria-expanded="false"
                aria-controls="account-menu"
              >
                <span class="w-8 h-8 rounded-full bg-primary-soft text-primary border border-primary-border flex items-center justify-center text-xs font-bold">
                  ${escapeHtml(session.user.displayName.split(' ').slice(-1)[0]?.[0] || 'U')}
                </span>
                <span class="hidden sm:block text-right leading-tight">
                  <span class="block text-xs font-semibold text-ink">${escapeHtml(session.user.displayName)}</span>
                  <span class="block text-[11px] text-ink-muted font-mono" translate="no">${escapeHtml(session.user.username)}</span>
                </span>
                ${iconSvg('chevronRight', 'account-chevron w-4 h-4')}
              </button>
              <div id="account-menu" class="header-popover" hidden>
                <div class="rounded-md bg-surface-subtle px-3 py-2.5">
                  <p class="text-sm font-semibold text-ink">${escapeHtml(session.user.displayName)}</p>
                  <p class="mt-0.5 text-xs text-ink-secondary">${escapeHtml(actor.label)}</p>
                  <p class="mt-1 text-[11px] text-ink-muted truncate">${escapeHtml(session.user.orgName)}</p>
                </div>
                <button type="button" id="btn-account-logout" class="ds-btn ds-btn-ghost ds-btn-sm mt-2 w-full justify-start text-status-error hover:bg-status-error-bg">
                  ${iconSvg('logout', 'w-4 h-4')}
                  <span>Đăng xuất</span>
                </button>
              </div>
            </div>
          </div>
        </header>

        <!-- Main Content -->
        <main id="main-content" tabindex="-1" class="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto space-y-6">
          <!-- Breadcrumb & Page Heading -->
          <div class="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div class="min-w-0">
              <nav aria-label="Breadcrumb" class="mb-2">
                <ol class="flex items-center flex-wrap gap-1.5">
                  ${breadcrumbHtml}
                </ol>
              </nav>
              <h1 class="text-xl sm:text-2xl font-bold text-ink">${escapeHtml(pageTitle)}</h1>
              ${pageSubtitle ? `<p class="mt-1 text-sm text-ink-secondary">${escapeHtml(pageSubtitle)}</p>` : ''}
            </div>
            ${pageActionsHtml ? `<div class="flex flex-wrap items-center gap-2.5 shrink-0">${pageActionsHtml}</div>` : ''}
          </div>

          <!-- View Body -->
          ${contentHtml}
        </main>
      </div>
    </div>
  `;
}

export function bindLayoutEvents({ onLogout, onSwitchActor }) {
  document.body.classList.remove('sidebar-open');
  layoutEventsController?.abort();
  layoutEventsController = new AbortController();
  const { signal } = layoutEventsController;
  const sidebar = document.getElementById('app-sidebar');
  const appLayout = document.querySelector('.app-layout');
  const backdrop = document.getElementById('sidebar-backdrop');
  const openBtn = document.getElementById('btn-open-sidebar');
  const closeBtn = document.getElementById('btn-close-sidebar');
  const collapseBtn = document.getElementById('btn-toggle-sidebar');
  const accountButton = document.getElementById('btn-account-menu');
  const accountMenu = document.getElementById('account-menu');
  let accountMenuTimer;
  let sidebarCloseTimer;
  let mobileSidebarOpen = false;
  const sidebarMediaQuery = window.matchMedia('(min-width: 1024px)');

  const updateSidebarAccessibility = () => {
    const isAccessible = sidebarMediaQuery.matches || mobileSidebarOpen;
    sidebar?.setAttribute('aria-hidden', String(!isAccessible));
    if (sidebar) sidebar.inert = !isAccessible;
    openBtn?.setAttribute('aria-expanded', String(mobileSidebarOpen));
  };

  const closeSidebar = () => {
    mobileSidebarOpen = false;
    document.body.classList.remove('sidebar-open');
    sidebar?.classList.add('-translate-x-full');
    backdrop?.classList.remove('is-open');
    backdrop?.setAttribute('aria-hidden', 'true');
    if (backdrop) {
      window.clearTimeout(sidebarCloseTimer);
      sidebarCloseTimer = window.setTimeout(() => {
        if (!backdrop.classList.contains('is-open')) backdrop.classList.add('hidden');
      }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200);
    }
    updateSidebarAccessibility();
    if (!sidebarMediaQuery.matches) openBtn?.focus();
  };

  const openSidebar = () => {
    mobileSidebarOpen = true;
    document.body.classList.add('sidebar-open');
    window.clearTimeout(sidebarCloseTimer);
    backdrop?.classList.remove('hidden');
    if (backdrop) {
      window.requestAnimationFrame(() => {
        if (mobileSidebarOpen) backdrop.classList.add('is-open');
      });
    }
    backdrop?.setAttribute('aria-hidden', 'false');
    sidebar?.classList.remove('-translate-x-full');
    updateSidebarAccessibility();
    closeBtn?.focus();
  };

  const closeAccountMenu = (restoreFocus = false) => {
    if (!accountButton || !accountMenu || accountMenu.hidden) return;
    accountButton.setAttribute('aria-expanded', 'false');
    accountMenu.classList.remove('is-open');
    accountMenu.classList.add('is-closing');
    window.clearTimeout(accountMenuTimer);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    accountMenuTimer = window.setTimeout(() => {
      accountMenu.hidden = true;
      accountMenu.classList.remove('is-closing');
      if (restoreFocus) accountButton.focus();
    }, reducedMotion ? 0 : 140);
  };

  const handleViewportChange = () => {
    if (sidebarMediaQuery.matches && mobileSidebarOpen) {
      mobileSidebarOpen = false;
      document.body.classList.remove('sidebar-open');
      backdrop?.classList.remove('is-open');
      backdrop?.classList.add('hidden');
      backdrop?.setAttribute('aria-hidden', 'true');
      sidebar?.classList.add('-translate-x-full');
    }
    updateSidebarAccessibility();
  };

  openBtn?.addEventListener('click', openSidebar, { signal });
  window.addEventListener('resize', handleViewportChange, { signal });
  handleViewportChange();
  closeBtn?.addEventListener('click', closeSidebar, { signal });
  backdrop?.addEventListener('click', closeSidebar, { signal });
  collapseBtn?.addEventListener('click', () => {
    const isCollapsed = appLayout?.classList.toggle('sidebar-is-collapsed') || false;
    collapseBtn.setAttribute('aria-expanded', String(!isCollapsed));
    collapseBtn.setAttribute('aria-label', isCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng');
    collapseBtn.title = isCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng';
  }, { signal });

  accountButton?.addEventListener('click', () => {
    if (!accountMenu) return;
    if (accountButton.getAttribute('aria-expanded') === 'true') {
      closeAccountMenu();
      return;
    }
    window.clearTimeout(accountMenuTimer);
    accountMenu.hidden = false;
    accountMenu.classList.remove('is-closing');
    accountButton.setAttribute('aria-expanded', 'true');
    window.requestAnimationFrame(() => {
      if (!accountMenu.hidden && accountButton.getAttribute('aria-expanded') === 'true') {
        accountMenu.classList.add('is-open');
      }
    });
  }, { signal });

  document.addEventListener('pointerdown', (event) => {
    if (accountMenu && !accountMenu.hidden && !accountMenu.contains(event.target) && !accountButton?.contains(event.target)) {
      closeAccountMenu();
    }
  }, { signal });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (accountMenu && !accountMenu.hidden) closeAccountMenu(true);
      if (mobileSidebarOpen && !document.querySelector('dialog[open]')) closeSidebar();
    }
  }, { signal });

  document.addEventListener('click', (event) => {
    if (mobileSidebarOpen && event.target instanceof Element && event.target.closest('a[href^="#"]')) closeSidebar();
  }, { signal });

  document.getElementById('btn-account-logout')?.addEventListener('click', () => {
    closeAccountMenu();
    onLogout?.();
  }, { signal });
  document.getElementById('btn-switch-actor')?.addEventListener('click', () => {
    if (mobileSidebarOpen) closeSidebar();
    onSwitchActor?.();
  }, { signal });
}
