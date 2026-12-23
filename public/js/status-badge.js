import { esc } from './common.js';
import { STATUS_ICONS } from './status-icons.js';

// A tooltip in the page layer stays visible even inside scrolling tables.
export function statusBadge(sid, label, count = 1) {
  const pos = STATUS_ICONS.indexOf(sid);
  if (pos < 0) return '';
  const text = esc(label + (count > 1 ? ' ×' + count : ''));
  const offset = `${-(pos % 8) * 21}px ${-Math.floor(pos / 8) * 28}px`;
  return `<button type="button" class="status-icon" data-status="${sid}" aria-label="${text}" style="background-position:${offset}">${count > 1 ? '<b>' + esc(count) + '</b>' : ''}</button>`;
}

export function statusTips(root) {
  let tip = document.querySelector('#status-tip');
  if (!tip) {
    tip = document.createElement('div');
    tip.id = 'status-tip';
    tip.setAttribute('role', 'tooltip');
    document.body.append(tip);
    const hide = () => { tip.hidden = true; };
    window.addEventListener('scroll', hide, true);
    document.addEventListener('pointerdown', (e) => { if (!e.target.closest?.('[data-status]')) hide(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
  }
  tip.hidden = true;
  for (const el of root.querySelectorAll('[data-status]')) {
    const show = () => {
      tip.textContent = el.getAttribute('aria-label');
      tip.hidden = false;
      const r = el.getBoundingClientRect();
      const left = Math.max(6, Math.min(innerWidth - tip.offsetWidth - 6, r.left + r.width / 2 - tip.offsetWidth / 2));
      tip.style.left = left + 'px';
      tip.style.top = (r.top > tip.offsetHeight + 8 ? r.top - tip.offsetHeight - 6 : r.bottom + 6) + 'px';
    };
    el.addEventListener('focus', show);
    el.addEventListener('pointerenter', show);
    el.addEventListener('click', (e) => { e.stopPropagation(); show(); });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') e.stopPropagation();
    });
    el.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') tip.hidden = true; });
    el.addEventListener('blur', () => { tip.hidden = true; });
  }
}
