// Small shared UI helpers: modal dialog and toast.
const modalEl = () => document.getElementById('modal');

export function openModal(innerHTML, onMount) {
  const ov = modalEl();
  ov.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${innerHTML}</div>`;
  ov.hidden = false;
  const close = () => { ov.hidden = true; ov.innerHTML = ''; document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  ov.onclick = (e) => { if (e.target === ov) close(); };
  ov.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', close));
  if (onMount) onMount(ov.querySelector('.modal'), close);
  return close;
}

let toastTimer = null;
export function toast(msg, ms = 2600) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, ms);
}
