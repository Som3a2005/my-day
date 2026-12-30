// Show mode: the app as it may be seen on YouTube. These screens are separate, so nothing private can slip in.
import * as C from './core.js';
import * as DB from './store.js';
import * as F from './film.js';
import { chime, h, hold, icon, s } from './ui.js';

const { state } = DB; const set = () => state.settings; const MONTH = (d, o = 'short') => C.fmtDate(d, { month: o });
// Words about faith, food, health, times and countdowns, plus my own words (names, places).
const WORDS = /iftar|suhoor|maghrib|\bfajr|\bisha\b|\basr\b|dhuhr|zuhr|jumu|pray|mosque|ramadan|taraweeh|quran|adhkar|\bdua\b|\beid\b|\bfasting|you fast\b|food|\beat|\bate\b|\bbite|meal|\brice\b|chicken|\begg|onion|\bsalt|snack|soup|bread|banana|honey|kitchen|cook|\bplate|fridge|coffee|\btea\b|lunch|breakfast|dinner|\bpain|medic|doctor|stomach|\b(my|your|body) weight|\bkg\b|\bsleep|\bnap\b|\bhurt|\bill\b|\bsick|blister|\d{1,2}:\d\d|\b\d{1,2} ?(am|pm)\b|\b\w+ (days?|weeks?) (left|to go|away)|\bis in \w+ (days?|weeks?)|time left|until\b.*\b(race|start)\b/i;
export function safeWith(st) {
  const own = String(st.hideWords || '').split(/[,\n]/).map((x) => x.trim().toLowerCase()).filter((x) => x.length > 1).concat(st.brand ? st.brand.toLowerCase() : []);
  if (st.race_date) for (const o of [{ day: 'numeric', month: 'long' }, { day: 'numeric', month: 'short' }]) { const t = C.fmtDate(st.race_date, o).toLowerCase(); own.push(t, t.split(' ').reverse().join(' ')); } own.push(st.race_date || '\u0000');
  return (t) => !WORDS.test(t) && !own.some((w) => t.toLowerCase().includes(w));
}

const N = '2030-01-04'; // an invented week, only in memory
function demoWeek() {
  const T = [['The start', 'First run-walk', 'run', 3], ['The empty wall', 'Rest', 'rest', 0], ['Two hands', 'Strength', 'strength', 0], ['Quiet water', 'Easy swim', 'swim', 0], ['One hard minute', 'Strength', 'strength', 0], ['A little further', 'Run-walk', 'run', 5], ['The night before', 'Easy bike', 'bike', 0]];
  const W = [['Your shoes, standing still', 'You run past the phone', 'Your face after, only breath'], ['Draw the wall', 'Fill one box'], ['One full set, no cut', 'Your hands on the floor'], ['The goggles at the edge', 'One slow length'], ['One hard minute', 'The last repeat'], ['A pass in soft light', 'Say one true sentence'], ['The wheel turns', 'Your hand fills box 7', 'The shoes at the door']];
  const d = { plans: {}, films: {}, days: {}, settings: { start: N, race_date: '2030-11-15', race_name: 'the 100 km', finish_lines: [], tiny: [{ text: 'Walk for 10 minutes' }, { text: 'Read 3 lines' }, { text: "Write tomorrow's first step" }], brand: '', hideWords: '' } };
  for (let i = 0; i < 315; i++) { const k = C.addDays(N, i); const t = T[i % 7]; d.plans[k] = { training: [{ title: t[1], kind: t[2], km: t[3], minutes: 30, time: '' }] }; d.films[k] = { title: t[0], story: '', shots: W[i % 7].map((w, j) => ({ what: `${j ? '' : 'MUST: '}${w}`, how: '', when: 'Any time' })), questions: [] }; }
  for (let i = 0; i < 6; i++) if (i !== 4) d.days[C.addDays(N, i)] = { ...C.newDay(), box: true, film: d.films[C.addDays(N, i)].shots.map((x) => x.what), logs: T[i][3] ? [{ status: 'done', title: T[i][1], kind: 'run', km: T[i][3], minutes: 30 }] : [] };
  for (const [n, t] of [[35, '30 min'], [140, 'Half marathon'], [217, 'Marathon'], [266, '50 km']]) d.settings.finish_lines.push({ date: C.addDays(N, n), title: t }); return d;
}

export function makeShow({ go, save, bar, today, render, edit }) {
  let demo = null; let pop = ''; let ran = false; let stopRun = null; const S = () => demo || state; const st = () => S().settings; const now = () => (demo ? C.addDays(N, 6) : today()); const rec = (d) => S().days[d] || C.newDay();
  const put = (p) => save(DB.saveSettings(p)); const change = (d, fn) => { if (!demo) return edit(d, fn); const r = structuredClone(rec(d)); fn(r); demo.days[d] = r; render(); return Promise.resolve(); };
  const num = (d) => C.diffDays(st().start, d) + 1; const ok = (t) => safeWith(st())(t);
  const active = () => !!(demo || set().show);
  const off = () => { demo = null; stopRun?.(); put({ show: false }).then(() => go('')); }; const start = (d) => { demo = d ? demoWeek() : null; ran = false; (d ? Promise.resolve(render()) : put({ show: true })).then(() => { go(''); render(); scrollTo(0, 0); }); };
  // A box is gold like the box on the paper wall: training done, or a kept rest day, or my own tick.
  const auto = (d) => { const t = F.trainingOf(S(), d); return t === 'done' || (t !== 'not' && t !== '?' && C.kept(S().days[d])); };
  const done = (d) => { const r = rec(d); return d > now() ? false : typeof r.box === 'boolean' ? r.box : d < now() && auto(d); };
  const past = (d) => d < now() && d >= st().start;
  const race = () => { const r = st(); return [String(ok(r.race_name || '') && r.race_name || 'The race').replace(/^the /i, '').toUpperCase(), r.race_date ? MONTH(r.race_date, 'long') : '']; };
  const train = (d) => { const l = (S().plans[d]?.training || []).filter((x) => !C.isRest(x)); return l.length ? l.map((x) => x.title.replace(/^RACE: /, '')).filter(ok).join(' + ') || 'Training' : 'Rest'; };
  const title = (d) => { const t = S().films[d]?.title; return t && ok(t) ? t : train(d); };
  const mark = (k, o, big) => h('i', { class: `sk${o ? ' on' : ''}${big ? ' bigk' : ''}${pop === k && o ? ' go2' : ''}` }, s('svg', { viewBox: '0 0 48 48', 'aria-hidden': 'true' }, s('path', { d: 'M13 25l8 8 15-17', pathLength: 100, fill: 'none', stroke: '#0E0E0E', 'stroke-width': 5.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })));
  const tap = (d, k, o, fn) => { if (!o) chime([784, 1175], set().tickSound); pop = o ? '' : k; change(d, fn).then(() => { pop = ''; }); };
  const head = (t, big) => hold(h('header', { class: `shh${big ? ' bigh' : ''}` }, h('h1', {}, t)), off);

  function day(d) {
    const n = num(d); const o = done(d); const f = S().films[d]; const r = rec(d);
    if (past(d) && !o) { const small = st().tiny.map((x) => x.text).filter(ok); return [head(`DAY ${n}`, true), h('div', { class: 'wrap sday' }, h('div', { class: 'one' }), h('p', { class: 'stt' }, 'This day stayed empty.'), h('p', { class: 'sln' }, small.length ? 'The small plan for a day like this:' : 'The next day is still there.'), small.map((x) => h('p', { class: 'sml' }, x)))]; }
    const L = (f?.shots || []).filter((x) => ok(F.bare(x)));
    return [head(`DAY ${Math.max(0, n)}`, true), h('div', { class: 'wrap sday' }, h('p', { class: 'stt' }, n < 1 ? 'Before the start' : title(d)), n >= 1 && title(d) !== train(d) && h('p', { class: 'sln' }, train(d)),
      L.length > 0 && n >= 1 && h('div', { class: 'sfl' }, L.map((x) => { const k = F.ticked(r, x.what); return h('button', { class: `ssh${k ? ' done' : ''}`, role: 'checkbox', 'aria-checked': String(k), disabled: d > now(), onclick: () => tap(d, x.what, k, (q) => { const l = q.film || []; q.film = k ? l.filter((w) => w !== x.what) : [...l, x.what]; }) }, mark(x.what, k), h('b', {}, F.bare(x))); }))),
    n >= 1 && d <= now() && h('div', { class: 'bigw' }, h('button', { role: 'checkbox', 'aria-checked': String(o), 'aria-label': 'This day is done', onclick: () => tap(d, `box${d}`, o, (q) => { q.box = !o; }) }, mark(`box${d}`, o, true)))];
  }
  const box = (d, big) => h('button', { class: `yb${done(d) ? ' on' : ''}${d === now() ? ' now' : ''}${big ? ' yg' : ''}`, 'aria-label': `Day ${num(d)}${done(d) ? ', done' : ''}`, disabled: d > now(), onclick: () => { if (stopRun) return; go(`day/${d}`); } }, big || '');
  function week() { const a = F.friday(now()); const w = Array.from({ length: 7 }, (_, i) => C.addDays(a, i)).filter((d) => num(d) > 0); return [head('The week'), h('div', { class: 'wrap swk' }, w.map((d) => h('button', { class: `sw7${d === now() ? ' now' : ''}`, disabled: d > now(), onclick: () => go(`day/${d}`) }, mark(`w${d}`, done(d)), h('span', {}, h('b', {}, title(d)), h('small', {}, `Day ${num(d)}, ${train(d)}`)))))]; }
  function month() { const m = now().slice(0, 7); let a = `${m}-01`; if (a < st().start) a = st().start; const D = []; for (let d = a; d.slice(0, 7) === a.slice(0, 7); d = C.addDays(d, 1)) D.push(d); return [head(MONTH(a, 'long')), h('div', { class: 'wrap' }, h('div', { class: 'smo' }, Array.from({ length: (C.weekday(D[0] || a) + 2) % 7 }, () => h('span')), D.map((d) => h('button', { class: `ym${done(d) ? ' on' : ''}${d === now() ? ' now' : ''}`, disabled: d > now(), onclick: () => go(`day/${d}`) }, num(d)))))]; }
  function year() {
    const a = F.friday(st().start); const r = st().race_date; const bigs = {}; for (const f of st().finish_lines) { const t = f.title.toLowerCase(); const l = /\b30 min/.test(t) ? '30 MIN' : /half marathon|\b21 km/.test(t) ? '21 KM' : /^marathon|\b42 km/.test(t) ? '42 KM' : /\b50 km/.test(t) ? '50 KM' : ''; if (l && f.date !== r) bigs[f.date] = l; }
    const end = r || C.addDays(st().start, 364); const rows = []; let last = ''; for (let w = a; w < end; w = C.addDays(w, 7)) { const D = Array.from({ length: 7 }, (_, i) => C.addDays(w, i)).filter((d) => d < end); if (!D.length) break; const m = MONTH(D.at(-1)); const lab = m !== last ? m : ''; last = m; const g = D.some((d) => bigs[d]); rows.push(h('div', { class: `yr${g ? ' yrb' : ''}` }, h('small', {}, lab), D.map((d) => (d < st().start ? h('span', { class: 'yx' }) : box(d, bigs[d]))), Array.from({ length: 7 - D.length }, () => h('span', { class: 'yx' })))); }
    const [n, m] = race(); const e = h('div', { class: `yend${r && done(r) ? ' on' : ''}` }, h('b', {}, n), h('span', {}, m)); if (!ran) { ran = true; requestAnimationFrame(() => setTimeout(run, 1200)); } return [head('The year'), h('div', { class: 'wrap yall' }, rows, e)];
  }
  // Moves the whole page with one animation on the graphics chip, so it stays smooth while the screen is recorded.
  function run() {
    const el = document.querySelector('.yall')?.parentElement; if (!el || scrollY > 2 || matchMedia('(prefers-reduced-motion:reduce)').matches) return; const dist = document.documentElement.scrollHeight - innerHeight; if (dist < 40) return;
    const an = el.animate([{ transform: 'translate3d(0,0,0)' }, { transform: `translate3d(0,${-dist}px,0)` }], { duration: Math.max(9000, dist * 13), easing: 'cubic-bezier(.35,0,.35,1)', fill: 'forwards' }); let over = false;
    const stop = () => { if (over) return; over = true; const y = Math.min(dist, Math.max(0, -new DOMMatrix(getComputedStyle(el).transform).m42)); an.cancel(); scrollTo(0, y); for (const k of ['pointerdown', 'wheel', 'touchstart']) removeEventListener(k, stop, true); setTimeout(() => { stopRun = null; }, 350); };
    stopRun = stop; an.onfinish = stop; for (const k of ['pointerdown', 'wheel', 'touchstart']) addEventListener(k, stop, { capture: true, passive: true });
  }
  const longest = () => Object.entries(S().days).reduce((a, [d, r]) => (d >= st().start ? Math.max(a, ...r.logs.filter((l) => l.kind === 'run' && l.status !== 'not').map((l) => l.km || 0)) : a), 0);
  function road() {
    const km = Math.min(100, longest()); const y = (k) => 620 - k * 5.8; const from = demo ? 0 : Math.min(set().roadSeen || 0, km); const dot = s('g', { transform: `translate(70 ${y(from)})` }, s('circle', { r: 17, fill: '#D82424' })); const lab = s('text', { x: 44, y: 11, class: 'rkm' }); lab.textContent = `${Math.round(km * 10) / 10} km`; dot.append(lab);
    const svg = s('svg', { viewBox: '0 0 353 650', class: 'srd', role: 'img', 'aria-label': `The road. Longest run ${km} km of 100` }, s('line', { x1: 70, x2: 70, y1: y(0), y2: y(100), stroke: '#4a453a', 'stroke-width': 10, 'stroke-linecap': 'round' }), km > 0 && s('line', { x1: 70, x2: 70, y1: y(0), y2: y(km), stroke: '#C9A957', 'stroke-width': 10, 'stroke-linecap': 'round' }), [0, 10, 21, 42, 50, 100].filter((k) => Math.abs(k - km) > 4 || k === 100 && km < 96).map((k) => { const t = s('text', { x: 110, y: y(k) + 7, class: k === 100 ? 'rk rk1' : 'rk' }); t.textContent = k === 100 ? '100 KM' : k; return [s('line', { x1: 58, x2: 82, y1: y(k), y2: y(k), stroke: '#0E0E0E', 'stroke-width': 3 }), t]; }).flat(), dot);
    if (from !== km && !matchMedia('(prefers-reduced-motion:reduce)').matches) { let t0; const f = (t) => { t0 ??= t; const p = Math.min(1, Math.max(0, (t - t0 - 500) / 1600)); const e = 1 - (1 - p) ** 3; dot.setAttribute('transform', `translate(70 ${y(from + (km - from) * e)})`); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); } else dot.setAttribute('transform', `translate(70 ${y(km)})`);
    if (!demo && set().roadSeen !== km) DB.saveSettings({ roadSeen: km }).catch(() => {}); return [head('The road'), h('div', { class: 'wrap' }, svg)];
  }
  const TABS = [['', 'Today'], ['week', 'Week'], ['month', 'Month'], ['year', 'Year'], ['road', 'Road']];
  const view = (r, a) => { if (r !== 'year') { ran = false; stopRun?.(); } if (r === 'day' && C.isDate(a) && num(a) > 0 && a <= now()) return day(a); return ({ week, month, year, road }[r] || (() => day(now())))(); };
  const tabs = (r) => TABS.map(([x, n]) => h('button', { class: (r === x || (r === 'day' && x === '') || (!TABS.some((q) => q[0] === r) && x === '')) ? 'on' : '', onclick: () => go(x) }, n));

  function vShow() {
    const w = h('input', { id: 'hw', type: 'text', value: set().hideWords, placeholder: 'names, places', maxlength: 400, onchange: (e) => DB.saveSettings({ hideWords: e.target.value }) });
    return [bar('Show mode', 'more'), h('div', { class: 'pad' }, h('p', {}, 'On or off: hold the title at the top for one second.'), h('button', { class: 'btn go', onclick: () => start(false) }, 'Turn on show mode'), h('button', { class: 'btn', onclick: () => start(true) }, 'Demo week'),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: set().tickSound, onchange: (e) => { chime([784, 1175], e.target.checked); DB.saveSettings({ tickSound: e.target.checked }); } }), 'Sound of the gold tick'), h('label', { for: 'hw' }, 'Other words to hide, with a comma between them'), w, h('p', { class: 'mt' }, 'Shots with these words do not show.'))];
  }
  return { active, start, view, tabs, vShow, demo: () => !!demo };
}
