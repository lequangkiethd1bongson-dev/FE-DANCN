import { ACTORS } from '../constants/actors.js';
import { escapeHtml } from '../utils/format.js';
import { iconSvg } from '../utils/icons.js';

/**
 * Trang thông báo lộ trình cho các phân hệ thuộc Giai đoạn 2–7.
 * Tuân thủ Phần 12: Không tạo nút bấm giả chỉ để trang trí.
 */
export function renderStagePlaceholderPage({ actorCode, menuItem }) {
  const actor = ACTORS[actorCode];
  return `
    <section class="ds-card p-8 max-w-2xl">
      <div class="flex items-start gap-4">
        <div class="w-11 h-11 rounded-xl bg-primary-soft text-primary border border-primary-border flex items-center justify-center shrink-0">
          ${iconSvg(menuItem.icon || 'layers', 'w-5 h-5')}
        </div>
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <span class="ds-badge ds-badge-info">Chưa triển khai – Giai đoạn ${menuItem.stage}</span>
            <span class="font-mono text-xs text-ink-muted" translate="no">${escapeHtml(menuItem.id)}</span>
          </div>
          <h2 class="mt-3 text-lg font-bold text-ink">${escapeHtml(menuItem.label)}</h2>
          <p class="mt-1.5 text-sm text-ink-secondary leading-relaxed">
            Màn hình này thuộc vai trò <strong>${escapeHtml(actor.label)}</strong> và nằm trong kế hoạch triển khai <strong>Giai đoạn ${menuItem.stage}</strong>.
            Trong Giai đoạn 1, hệ thống tập trung hoàn thiện Design System, bố cục dùng chung, Mock Login, điều hướng 5 Actor và Dashboard tổng quan.
          </p>
          <div class="mt-5">
            <a href="#${escapeHtml(actor.defaultRoute)}" class="ds-btn ds-btn-primary ds-btn-sm">
              ${iconSvg('chevronLeft', 'w-4 h-4')}
              <span>Quay lại Tổng quan ${escapeHtml(actor.shortLabel)}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  `;
}
