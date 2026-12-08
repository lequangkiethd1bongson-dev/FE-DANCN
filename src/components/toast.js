import { escapeHtml } from '../utils/format.js';
import { iconSvg } from '../utils/icons.js';

const TOAST_META = {
  success: { cls: 'ds-toast-success', icon: 'check-circle', iconColor: 'text-status-success' },
  error: { cls: 'ds-toast-error', icon: 'xCircle', iconColor: 'text-status-error' },
  warning: { cls: 'ds-toast-warning', icon: 'alert', iconColor: 'text-status-warning' },
  info: { cls: 'ds-toast-info', icon: 'info', iconColor: 'text-status-info' },
};

export function showToast({ type = 'info', title = '', message = '', duration = 4200 }) {
  const region = document.getElementById('toast-region');
  if (!region) return;

  const meta = TOAST_META[type] || TOAST_META.info;
  const toastEl = document.createElement('div');
  toastEl.className = `ds-toast ${meta.cls}`;
  toastEl.setAttribute('role', type === 'error' ? 'alert' : 'status');

  toastEl.innerHTML = `
    <span class="${meta.iconColor} mt-0.5">${iconSvg(meta.icon, 'w-5 h-5')}</span>
    <div class="flex-1 min-w-0">
      ${title ? `<p class="text-sm font-semibold text-ink">${escapeHtml(title)}</p>` : ''}
      ${message ? `<p class="text-xs text-ink-secondary mt-0.5 break-words">${escapeHtml(message)}</p>` : ''}
    </div>
    <button
      type="button"
      class="ds-btn ds-btn-ghost ds-btn-icon -mr-1 -mt-1 text-ink-muted hover:text-ink"
      aria-label="Đóng thông báo"
    >
      ${iconSvg('close', 'w-4 h-4')}
    </button>
  `;

  let autoCloseTimer;
  let isLeaving = false;
  const removeToast = () => {
    if (isLeaving) return;
    isLeaving = true;
    window.clearTimeout(autoCloseTimer);
    toastEl.classList.add('is-leaving');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(() => toastEl.remove(), reducedMotion ? 0 : 150);
  };

  toastEl.querySelector('button')?.addEventListener('click', removeToast);
  region.appendChild(toastEl);

  if (duration > 0) {
    autoCloseTimer = window.setTimeout(removeToast, duration);
  }
}
