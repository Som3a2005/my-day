// Small helpers: build elements, sheets, toast, celebration. Text always goes in as text, never as HTML.
export function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'value') e.value = v;
    else if (k === 'checked') e.checked = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(Infinity).filter((x) => x !== null && x !== undefined && x !== false && x !== ''));
  return e;
}
const NS = 'http://www.w3.org/2000/svg';
export function s(tag, props, ...kids) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(props || {})) e.setAttribute(k, v);
  e.append(...kids.flat().filter(Boolean)); return e;
}
const PATHS = {
  tick: ['M5 12.5l4.6 4.6L19 7.5', 3.2], chev: ['M9 5l7 7-7 7', 2.2], back: ['M15 5l-7 7 7 7', 2.6], plus: ['M12 5v14M5 12h14', 3],
  eye: ['M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0', 1.9],
  shut: ['M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM4 20L20 4', 1.9], down: ['M5 9l7 7 7-7', 2.2],
  late: ['M12 7v5.5l3.5 2', 2.6], made: ['M7 13a5 5 0 1 0 2-5M9 4.5V8.4h3.8', 2.4], dash: ['M6 12h12', 3], cam: ['M3 7h11v10H3zM14 11l6-3v8l-6-3', 2],
};
export const icon = (n, color = 'currentColor', size = 20) => s('svg', { viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': 'true' },
  s('path', { d: PATHS[n][0], fill: 'none', stroke: color, 'stroke-width': PATHS[n][1], 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));

let timer;
export function toast(text) {
  if (document.documentElement.classList.contains('show')) return; // nothing on top while I film the screen
  const t = document.getElementById('toast'); t.textContent = text; t.classList.add('on');
  clearTimeout(timer); timer = setTimeout(() => t.classList.remove('on'), 3200);
}
export function sheet(title, build) {
  const d = h('dialog', { 'aria-label': title });
  const close = () => { d.close(); };
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', (e) => { if (e.target === d) close(); });
  const box = h('div', { class: 'sh' }, h('h2', { tabindex: '-1', autofocus: true }, title));
  d.append(box); box.append(...[build(close)].flat(3).filter(Boolean));
  document.body.append(d); d.showModal(); return close;
}
export const ask = (title, text, yes, fn, danger) => sheet(title, (close) => [h('p', {}, text), h('br'),
  h('button', { class: danger ? 'btn' : 'btn go', onclick: () => { close(); fn(); } }, yes), h('button', { class: 'btn quiet', onclick: close }, 'Cancel')]);

/* ---------- celebration ---------- */
let audio;
export function chime(notes, on) {
  if (!on) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume();
    notes.forEach((f, i) => {
      const o = audio.createOscillator(); const g = audio.createGain(); const t = audio.currentTime + i * 0.11;
      o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.5);
    });
  } catch { /* no sound is fine */ }
}
export function confetti() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const c = document.getElementById('fx'); const r = Math.min(devicePixelRatio || 1, 2); c.width = innerWidth * r; c.height = innerHeight * r;
  const x = c.getContext('2d'); const cols = ['#3FBF6B', '#C9A957', '#EFE6D2'];
  // torn paper scraps, thrown up from the counters
  const P = Array.from({ length: 70 }, (_, i) => ({ x: c.width * (0.2 + Math.random() * 0.6), y: c.height * 0.78, vx: (Math.random() - 0.5) * 13 * r, vy: -(9 + Math.random() * 13) * r, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.3, w: (6 + Math.random() * 9) * r, c: cols[i % 3], k: 0.3 + Math.random() * 0.5 }));
  let last = performance.now(); const t0 = last;
  (function f(now) {
    const dt = Math.min(2.5, (now - last) / 16.7); last = now; x.clearRect(0, 0, c.width, c.height);
    for (const p of P) {
      p.vy += 0.42 * r * dt; p.vx *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
      x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.beginPath(); x.moveTo(-p.w, -p.w * p.k); x.lineTo(p.w * 0.8, -p.w * p.k * 0.7); x.lineTo(p.w, p.w * p.k); x.lineTo(0, p.w * p.k * 0.75); x.lineTo(-p.w * 0.9, p.w * p.k); x.fill(); x.restore();
    }
    if (now - t0 < 1900) requestAnimationFrame(f); else x.clearRect(0, 0, c.width, c.height);
  })(last);
}
// A long press. A moving finger is a scroll, not a press.
export function hold(e, fn) {
  let t; let x; let y; const stop = () => clearTimeout(t); e.classList.add('hold');
  e.addEventListener('pointerdown', (q) => { x = q.clientX; y = q.clientY; stop(); t = setTimeout(() => { e.addEventListener('click', (c) => { c.preventDefault(); c.stopPropagation(); }, { capture: true, once: true }); fn(); }, 700); });
  e.addEventListener('pointermove', (q) => { if (Math.hypot(q.clientX - x, q.clientY - y) > 10) stop(); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) e.addEventListener(k, stop); e.addEventListener('contextmenu', (q) => q.preventDefault()); return e;
}
export async function share(text, name) {
  try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  copy(text);
}
export async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('Copied'); } catch { toast('Could not copy. Hold the text and copy it by hand.'); }
}
export async function saveFile(name, text) { // resolves true when the file was handed over
  const file = new File([text], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const a = h('a', { href: URL.createObjectURL(file), download: name }); document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000); return true;
}
