import { getDomainBadgeMeta, getStatusBadgeMeta } from '../constants/statuses.js';
import { escapeHtml } from '../utils/format.js';

export function renderBadge(label, variant = 'neutral') {
  const allowed = ['success', 'warning', 'error', 'info', 'neutral', 'primary'];
  const safeVariant = allowed.includes(variant) ? variant : 'neutral';
  return `
    <span class="ds-badge ds-badge-${safeVariant}">
      <span class="ds-badge-dot" aria-hidden="true"></span>
      <span>${escapeHtml(label)}</span>
    </span>
  `;
}

export function renderStatusBadge(statusId, fallbackName) {
  const meta = getStatusBadgeMeta(statusId, fallbackName);
  return renderBadge(meta.label, meta.variant);
}

export function renderDomainBadge(code) {
  const meta = getDomainBadgeMeta(code);
  return renderBadge(meta.label, meta.variant);
}
