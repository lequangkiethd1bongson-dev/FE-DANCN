import { escapeHtml } from '../utils/format.js';
import { iconSvg } from '../utils/icons.js';

export function closeDialogWithTransition(dialog) {
  if (!dialog.isConnected) return Promise.resolve();
  if (!dialog.open || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    if (dialog.open) dialog.close();
    dialog.remove();
    return Promise.resolve();
  }

  dialog.classList.add('is-closing');
  return new Promise((resolve) => {
    let finished = false;
    let timerId;
    const finish = () => {
      if (finished) return;
      finished = true;
      window.clearTimeout(timerId);
      dialog.removeEventListener('animationend', onAnimationEnd);
      if (dialog.open) dialog.close();
      dialog.remove();
      resolve();
    };
    const onAnimationEnd = (event) => {
      if (event.target === dialog && event.animationName === 'modal-exit') finish();
    };

    dialog.addEventListener('animationend', onAnimationEnd);
    timerId = window.setTimeout(finish, 160);
  });
}

/**
 * Modal xác nhận thao tác chuẩn Accessibility với phần tử <dialog> gốc của HTML5.
 */
export function openConfirmModal({
  title = 'Xác nhận thao tác',
  description = '',
  details = [],
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy bỏ',
  variant = 'primary', // primary | accent | danger
  onConfirm,
}) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const dialog = document.createElement('dialog');
  dialog.className = 'ds-modal';
  dialog.setAttribute('aria-labelledby', 'ds-modal-title');

  const btnVariantClass =
    variant === 'danger' ? 'ds-btn-danger' : variant === 'accent' ? 'ds-btn-accent' : 'ds-btn-primary';

  const detailsHtml =
    details && details.length
      ? `<dl class="mt-4 rounded-lg border border-line bg-surface-subtle p-3.5 space-y-2 text-xs">
          ${details
            .map(
              (d) => `
            <div class="flex items-start justify-between gap-4">
              <dt class="text-ink-secondary font-medium">${escapeHtml(d.label)}</dt>
              <dd class="text-ink font-semibold text-right break-words">${escapeHtml(d.value)}</dd>
            </div>`
            )
            .join('')}
        </dl>`
      : '';

  dialog.innerHTML = `
    <div class="p-6">
      <div class="flex items-start justify-between gap-4">
        <div class="flex items-start gap-3">
          <div class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
            variant === 'danger'
              ? 'bg-status-error-bg text-status-error'
              : variant === 'accent'
                ? 'bg-accent-soft text-accent'
                : 'bg-primary-soft text-primary'
          }">
            ${iconSvg(variant === 'danger' ? 'alert' : 'shield-check', 'w-5 h-5')}
          </div>
          <div>
            <h2 id="ds-modal-title" class="text-base font-bold text-ink">${escapeHtml(title)}</h2>
            ${description ? `<p class="mt-1 text-sm text-ink-secondary leading-relaxed">${escapeHtml(description)}</p>` : ''}
          </div>
        </div>
        <button
          type="button"
          data-modal-close
          class="ds-btn ds-btn-ghost ds-btn-icon -mt-1 -mr-1"
          aria-label="Đóng hộp thoại"
        >
          ${iconSvg('close', 'w-4 h-4')}
        </button>
      </div>
      ${detailsHtml}
      <p class="mt-4 rounded-md border border-status-error-border bg-status-error-bg px-3 py-2 text-sm text-status-error" data-modal-feedback role="alert" hidden></p>
      <div class="mt-6 flex items-center justify-end gap-3">
        <button type="button" data-modal-cancel class="ds-btn ds-btn-secondary">
          ${escapeHtml(cancelLabel)}
        </button>
        <button type="button" data-modal-confirm class="ds-btn ${btnVariantClass}">
          ${escapeHtml(confirmLabel)}
        </button>
      </div>
    </div>
  `;

  modalRoot.appendChild(dialog);

  const cleanup = () => closeDialogWithTransition(dialog);

  const confirmBtn = dialog.querySelector('[data-modal-confirm]');
  const cancelBtn = dialog.querySelector('[data-modal-cancel]');
  const closeBtn = dialog.querySelector('[data-modal-close]');
  const feedback = dialog.querySelector('[data-modal-feedback]');
  let isSubmitting = false;

  cancelBtn?.addEventListener('click', cleanup);
  closeBtn?.addEventListener('click', cleanup);
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    if (!isSubmitting) cleanup();
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog && !isSubmitting) cleanup();
  });

  confirmBtn?.addEventListener('click', async () => {
    if (isSubmitting) return;
    if (!onConfirm) {
      cleanup();
      return;
    }
    const originalText = confirmBtn.textContent;
    if (feedback) {
      feedback.textContent = '';
      feedback.hidden = true;
    }
    isSubmitting = true;
    confirmBtn.disabled = true;
    if (cancelBtn) cancelBtn.disabled = true;
    if (closeBtn) closeBtn.disabled = true;
    confirmBtn.classList.add('is-loading');
    confirmBtn.setAttribute('aria-busy', 'true');
    confirmBtn.textContent = 'Đang xử lý…';
    try {
      await onConfirm();
      await cleanup();
    } catch (error) {
      isSubmitting = false;
      confirmBtn.disabled = false;
      confirmBtn.textContent = originalText;
      if (cancelBtn) cancelBtn.disabled = false;
      if (closeBtn) closeBtn.disabled = false;
      confirmBtn.classList.remove('is-loading');
      confirmBtn.removeAttribute('aria-busy');
      if (feedback) {
        feedback.textContent = error instanceof Error ? error.message : 'Không thể hoàn tất thao tác. Vui lòng thử lại.';
        feedback.hidden = false;
      }
    }
  });

  dialog.showModal();
}
