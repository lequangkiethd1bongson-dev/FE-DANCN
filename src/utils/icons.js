/**
 * Bộ icon SVG vector đồng nhất (stroke 1.75px).
 * Mặc định gắn aria-hidden="true" cho icon trang trí đi kèm văn bản.
 */

const ICON_PATHS = {
  dashboard:
    '<rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" />',
  folder:
    '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />',
  'plus-circle':
    '<circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" />',
  document:
    '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" /><path d="M14 3v5h5M9 13h6M9 17h4" />',
  bell:
    '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" />',
  inbox:
    '<path d="M3 12l3-7h12l3 7v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7Z" /><path d="M3 12h5l2 3h4l2-3h5" />',
  alert:
    '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" /><path d="M12 9v4M12 17h.01" />',
  'shield-check':
    '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" /><path d="m9 12 2 2 4-4" />',
  history:
    '<path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5M12 7v5l3 2" />',
  scale:
    '<path d="M12 3v18M5 21h14M4 7h16" /><path d="m6 7-3 7a3 3 0 0 0 6 0L6 7ZM18 7l-3 7a3 3 0 0 0 6 0l-3-7Z" />',
  'check-circle':
    '<circle cx="12" cy="12" r="9" /><path d="m9 12 2 2 4-4" />',
  chart:
    '<path d="M3 3v18h18" /><path d="m7 14 4-4 4 3 5-6" />',
  users:
    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />',
  layers:
    '<path d="m12 2 9 5-9 5-9-5 9-5Z" /><path d="m3 12 9 5 9-5M3 17l9 5 9-5" />',
  palette:
    '<circle cx="12" cy="12" r="9" /><circle cx="9" cy="10" r="1" /><circle cx="15" cy="10" r="1" /><circle cx="9" cy="15" r="1" /><path d="M14.5 14.5a2 2 0 0 0 2.5 2.5" />',
  menu:
    '<path d="M4 6h16M4 12h16M4 18h16" />',
  close:
    '<path d="M18 6 6 18M6 6l12 12" />',
  search:
    '<circle cx="11" cy="11" r="7" /><path d="m21 21-4.35-4.35" />',
  logout:
    '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />',
  swap:
    '<path d="m7 16-4-4 4-4M3 12h18M17 8l4 4-4 4" />',
  chevronRight:
    '<path d="m9 18 6-6-6-6" />',
  chevronLeft:
    '<path d="m15 18-6-6 6-6" />',
  refresh:
    '<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" /><path d="M16 16h5v5" />',
  building:
    '<path d="M3 21h18M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M15 9h4a2 2 0 0 1 2 2v10M9 7h2M9 11h2M9 15h2" />',
  lock:
    '<rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" />',
  info:
    '<circle cx="12" cy="12" r="9" /><path d="M12 16v-4M12 8h.01" />',
  xCircle:
    '<circle cx="12" cy="12" r="9" /><path d="m15 9-6 6M9 9l6 6" />',
  eye:
    '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" />',
  eyeOff:
    '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" /><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" /><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" /><path d="m2 2 20 20" />',
  globe:
    '<circle cx="12" cy="12" r="9" /><path d="M3.6 9h16.8M3.6 15h16.8" /><path d="M12 3a14.5 14.5 0 0 1 0 18M12 3a14.5 14.5 0 0 0 0 18" />',
};

export function iconSvg(name, className = 'w-4 h-4', ariaHidden = true) {
  const path = ICON_PATHS[name] || ICON_PATHS.info;
  const hiddenAttr = ariaHidden ? 'aria-hidden="true"' : '';
  return `<svg class="${className} shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${hiddenAttr}>${path}</svg>`;
}
