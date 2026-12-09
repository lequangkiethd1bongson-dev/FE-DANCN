import { getActionLabel } from '../constants/statuses.js';
import { renderDataTableCard } from './data-table.js';
import { escapeHtml, formatDateTime } from '../utils/format.js';
import { iconSvg } from '../utils/icons.js';

export function renderPageTable({
  idPrefix,
  title,
  subtitle = '',
  rows = [],
  columns = [],
  searchValue = '',
  searchPlaceholder = 'Tìm kiếm…',
  headerExtraHtml = '',
  viewMode = 'table',
}) {
  return renderDataTableCard({
    idPrefix,
    title,
    subtitle,
    searchValue,
    searchPlaceholder,
    showStatusFilter: false,
    viewMode,
    columns,
    rows,
    meta: { page: 1, pageSize: Math.max(rows.length, 1), totalItems: rows.length, totalPages: rows.length ? 1 : 0 },
    headerExtraHtml,
    emptyTitle: 'Chưa có dữ liệu',
    emptyDescription: 'Thay đổi bộ lọc hoặc tạo bản ghi mới để bắt đầu.',
  });
}

export function renderFormFields(fields, values = {}, errors = {}, { prefix = 'field' } = {}) {
  return fields.map((field) => {
    const name = field.name;
    const id = `${prefix}-${name}`;
    const value = values[name] ?? field.value ?? '';
    const error = errors[name];
    const required = field.required ? 'required' : '';
    const invalid = error ? 'aria-invalid="true"' : '';
    const help = field.help ? `<p class="mt-1 text-xs text-ink-muted">${escapeHtml(field.help)}</p>` : '';
    const errorId = `${prefix}-error-${name}`;
    const describedBy = error ? `aria-describedby="${escapeHtml(errorId)}"` : '';
    let control;

    if (field.type === 'textarea') {
      control = `<textarea id="${escapeHtml(id)}" name="${escapeHtml(name)}" class="ds-textarea" ${required} ${invalid} ${describedBy} ${field.rows ? `rows="${field.rows}"` : ''}>${escapeHtml(value)}</textarea>`;
    } else if (field.type === 'select') {
      control = `
        <select id="${escapeHtml(id)}" name="${escapeHtml(name)}" class="ds-select" ${required} ${invalid} ${describedBy}>
          <option value="">${escapeHtml(field.placeholder || 'Chọn…')}</option>
          ${(field.options || []).map((option) => {
            const optionValue = typeof option === 'string' ? option : option.value;
            const label = typeof option === 'string' ? option : option.label;
            return `<option value="${escapeHtml(optionValue)}" ${String(optionValue) === String(value) ? 'selected' : ''}>${escapeHtml(label)}</option>`;
          }).join('')}
        </select>`;
    } else if (field.type === 'checkbox') {
      control = `
        <label class="flex items-center gap-2 min-h-10">
          <input id="${escapeHtml(id)}" name="${escapeHtml(name)}" type="checkbox" value="true" ${value ? 'checked' : ''} class="w-4 h-4 accent-primary" />
          <span class="text-sm text-ink-secondary">${escapeHtml(field.checkboxLabel || field.label)}</span>
        </label>`;
      return `
        <div class="${field.className || ''}">
          ${control}
          ${help}
          <p id="${escapeHtml(errorId)}" class="ds-field-error ${error ? '' : 'hidden'}" role="alert">${escapeHtml(error || '')}</p>
        </div>`;
    } else {
      control = `<input id="${escapeHtml(id)}" name="${escapeHtml(name)}" type="${escapeHtml(field.type || 'text')}" value="${escapeHtml(value)}" class="ds-input" ${required} ${invalid} ${describedBy} ${field.step ? `step="${escapeHtml(field.step)}"` : ''} ${field.min !== undefined ? `min="${escapeHtml(field.min)}"` : ''} ${field.max !== undefined ? `max="${escapeHtml(field.max)}"` : ''} ${field.readonly ? 'readonly' : ''} />`;
    }

    return `
      <div class="${field.className || ''}">
        <label for="${escapeHtml(id)}" class="ds-label">${escapeHtml(field.label)}${field.required ? ' *' : ''}</label>
        ${control}
        ${help}
        <p id="${escapeHtml(errorId)}" class="ds-field-error ${error ? '' : 'hidden'}" role="alert">${escapeHtml(error || '')}</p>
      </div>`;
  }).join('');
}

export function formValues(form) {
  const values = Object.fromEntries(new FormData(form).entries());
  for (const input of form.querySelectorAll('input[type="checkbox"]')) {
    values[input.name] = input.checked;
  }
  return values;
}

export function showFieldErrors(form, details = []) {
  const firstInvalid = details
    .map((detail) => {
      const field = form.querySelector(`[name="${CSS.escape(detail.field)}"]`);
      if (field) {
        field.setAttribute('aria-invalid', 'true');
        const error = document.getElementById(`${form.id}-error-${detail.field}`);
        if (error) {
          error.textContent = detail.message;
          error.classList.remove('hidden');
        }
      }
      return field;
    })
    .find(Boolean);
  firstInvalid?.focus();
}

export function escapeColumn(key, label, render = null, align = 'left', cardSpan = 'auto') {
  return {
    key,
    label,
    align,
    cardSpan,
    render: render || ((row) => escapeHtml(row[key] ?? '—')),
  };
}

export function renderInlineNotice(message, type = 'info') {
  const meta = type === 'warning'
    ? { cls: 'border-status-warning-border bg-status-warning-bg text-status-warning', icon: 'alert' }
    : type === 'error'
      ? { cls: 'border-status-error-border bg-status-error-bg text-status-error', icon: 'xCircle' }
      : { cls: 'border-status-info-border bg-status-info-bg text-status-info', icon: 'info' };
  return `
    <div class="rounded-xl border px-4 py-3 text-sm flex items-start gap-2.5 ${meta.cls}" role="status">
      <span class="mt-0.5 shrink-0">${iconSvg(meta.icon, 'w-4 h-4')}</span>
      <span class="leading-relaxed">${escapeHtml(message)}</span>
    </div>`;
}

export function renderTimeline(items = []) {
  if (!items.length) return '<p class="text-sm text-ink-muted">Chưa có lịch sử xử lý.</p>';
  return `
    <ol class="timeline-list space-y-4">
      ${items.map((item, idx) => `
        <li class="relative pl-6">
          <span class="absolute left-0 top-1.5 w-3 h-3 rounded-full ${idx === 0 ? 'bg-primary ring-4 ring-primary-soft' : 'bg-line-strong'}" aria-hidden="true"></span>
          <div class="border-l border-line pl-4 pb-3">
            <div class="flex flex-wrap items-baseline justify-between gap-2">
              <p class="text-sm font-semibold text-ink">${escapeHtml(getActionLabel(item.hanhDong || item.action))}</p>
              <time class="text-xs text-ink-muted tabular-nums">${escapeHtml(formatDateTime(item.thoiGian || item.timestamp))}</time>
            </div>
            ${item.newStatusName ? `<p class="mt-1 text-[11px] font-medium text-primary">${item.oldStatusName ? `${escapeHtml(item.oldStatusName)} → ` : ''}${escapeHtml(item.newStatusName)}</p>` : ''}
            <p class="mt-1 text-xs text-ink-secondary leading-relaxed">${escapeHtml(item.noiDung || item.content || '')}</p>
            <p class="mt-1.5 text-[11px] font-medium text-ink-muted">${escapeHtml(item.actorDisplay || item.actorName || 'Hệ thống')}</p>
          </div>
        </li>`).join('')}
    </ol>`;
}
