// Ayudas de interfaz.
// replaceChildren ignora valores vacíos (si no, aparecería el texto "null" en pantalla).
const _rc = Element.prototype.replaceChildren;
Element.prototype.replaceChildren = function (...kids) { return _rc.apply(this, kids.flat().filter(k => k != null && k !== false)); };
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
export const sample = (a, n) => shuffle(a).slice(0, n);

// Botón que exige mantener presionado (para que la niña no entre sola a la zona de adultos).
export function holdButton(label, ms, onDone, cls = '') {
  const ring = h('span', { class: 'hold-ring' });
  const b = h('button', { class: 'hold ' + cls, 'aria-label': label }, ring, h('span', { class: 'hold-label' }, label));
  let t = null, raf = null, start = 0;
  const step = () => { const p = Math.min(1, (performance.now() - start) / ms); b.style.setProperty('--p', p); if (p < 1) raf = requestAnimationFrame(step); };
  const down = e => { e.preventDefault(); start = performance.now(); b.classList.add('holding'); raf = requestAnimationFrame(step); t = setTimeout(() => { cancel(); onDone(); }, ms); };
  const cancel = () => { clearTimeout(t); cancelAnimationFrame(raf); b.classList.remove('holding'); b.style.setProperty('--p', 0); };
  b.addEventListener('pointerdown', down);
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, cancel));
  b.addEventListener('contextmenu', e => e.preventDefault());
  return b;
}

export function confetti(host) {
  const em = ['⭐', '🎈', '💛', '✨', '🌟'];
  const box = h('div', { class: 'confetti' });
  for (let i = 0; i < 14; i++) {
    const s = h('span', { style: { left: Math.random() * 100 + '%', animationDelay: Math.random() * 0.3 + 's', fontSize: 22 + Math.random() * 22 + 'px' } }, em[i % em.length]);
    box.append(s);
  }
  host.append(box);
  setTimeout(() => box.remove(), 2200);
}

export function toast(msg) {
  const t = h('div', { class: 'toast' }, msg);
  document.body.append(t);
  setTimeout(() => t.classList.add('show'), 10);
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2800);
}

export const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
