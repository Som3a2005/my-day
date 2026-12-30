import * as C from './core.js';
import { clashes, parsePlan } from './plan.js';
import * as DB from './store.js';
import { BLOCK, BODY, LEFT, coachReport, hardOf, sessionsOf, weekStats } from './reports.js';
import { kindGuide, figure, move, moveView, plain } from './moves.js';
import { recipes } from './recipes.js';
import { make, on } from './screens.js';
import { makeFilm } from './filmview.js';
import { makeShow } from './show.js';
import { makeChange } from './change.js';
import { makeShop } from './shop.js';
import { filmCounts } from './film.js';
import { COACH_MESSAGE } from './coach-message.js';
import { ask, chime, confetti, copy, h, hold, icon, s, saveFile, share, sheet, toast } from './ui.js';

const { state } = DB; const app = document.getElementById('app'); const tabs = document.getElementById('tabs');
const set = () => state.settings; const now = () => new Date();
let today; let popped = null; let celebrate = false; let peek = false; let tired = {};
const INK = '#0E0E0E'; const count = () => C.counters(state.days, today, set().start, on('repair'));

/* ================= moving around ================= */
// My day starts at Fajr. When training starts before Fajr, it opens an hour before the training.
const living = (t) => { const d = C.livingDay(t, state.days, set().adjust); const c = C.cairoDate(t); const e = c === d ? null : early(c); return e && C.mins(C.clock(t)) >= e - 60 ? c : d; };
const go = (x, again) => { if (again) render(); else location.hash = x; };
const route = () => location.hash.slice(1).split('/');
const swapTo = (x) => { history.replaceState(null, '', `#${x}`); render(); };
const back = (to) => () => (history.length > 1 ? history.back() : go(to));
window.addEventListener('hashchange', () => { peek = false; render(); scrollTo(0, 0); });

function render() {
  today = living(now());
  const [r = '', a, b] = route(); const y = scrollY;
  const friend = set().friend; const show = !friend && Show.active(); document.documentElement.classList.toggle('show', !!friend || show); tabs.hidden = !!friend; app.classList.toggle('alone', !!friend);
  if (friend) { tabs.replaceChildren(); app.replaceChildren(...F.friendView(friend).flat(3).filter(Boolean)); scrollTo(0, y); return; }
  if (show) { document.documentElement.classList.remove('hide'); tabs.replaceChildren(...Show.tabs(r)); app.replaceChildren(...Show.view(r, a).flat(3).filter(Boolean)); scrollTo(0, y); return; }
  document.documentElement.classList.toggle('hide', !!set().hidden);
  const main = { '': 'today', cal: 'cal', day: 'cal', session: '', meal: '', film: '', mobility: '', road: 'road', page: '', videos: '', deadlines: '', focus: '', quran: '', review: '', brain: 'road', badges: 'road', box: 'road', kit: 'road', shoes: 'road' };
  const cur = r in main ? main[r] : 'more';
  tabs.replaceChildren(...[['', 'Today', 'today'], ['cal', 'Calendar', 'cal'], ['road', 'Road', 'road'], ['more', 'More', 'more']].map(([x, n, k]) =>
    h('button', { class: cur === k ? 'on' : '', 'aria-current': cur === k ? 'page' : null, onclick: () => go(x) }, n)));
  const S = { '': vToday, cal: vCal, day: vDay, session: vSession, road: vRoad, more: vMore, import: vImport, reports: vReports, backup: vBackup, habits: vHabits, meal: vMeal, mobility: vMob, ...X.views, ...F.views, ...Ch, span: vSpan, shop: Shop.vShop, show: Show.vShow, prayers: vPrayers, reminders: vReminders, coach: vCoach }[r] || vToday;
  const covered = set().hidden && !['', 'cal', 'road', 'more'].includes(r);
  app.replaceChildren(...(covered ? [bar('Hidden', 'more'), h('div', { class: 'cover' }, h('div', {}, h('p', {}, 'This part is hidden for filming.'), h('br'), h('button', { class: 'btn', onclick: toggleHide }, 'Show it')))] : [S(a, b)].flat(3).filter(Boolean)));
  scrollTo(0, y);
  if (celebrate) { celebrate = false; confetti(); }
}
const toggleHide = () => save(DB.saveSettings({ hidden: !set().hidden }));
async function save(p) {
  try { await p; } catch { toast('Could not save on this phone. Free some space and try again.'); }
  render();
}
function edit(d, fn) { const rec = structuredClone(DB.day(d)); fn(rec); return save(DB.saveDay(d, rec)).then(() => (Show.active() || set().friend ? null : X.newBadge())); }
const bar = (title, to, ...end) => h('header', { class: 'bar' }, h('button', { class: 'ic', 'aria-label': 'Back', onclick: back(to) }, icon('back', 'currentColor', 26)), h('h1', {}, title), ...end);
const eye = () => h('button', { class: 'eye', 'aria-label': set().hidden ? 'Show private parts' : 'Hide private parts', 'aria-pressed': String(!!set().hidden), onclick: toggleHide }, icon(set().hidden ? 'shut' : 'eye', 'currentColor', 26));
const three = (d) => DB.day(d).snap?.three || set().three; const tinyNow = () => (set().fasting && set().fasting_tiny) || set().tiny; const tinyOf = (d) => DB.day(d).snap?.tiny || tinyNow();
const editable = (d) => d === today || (d === C.addDays(today, -1) && C.yesterdayOpen(now(), today, set().adjust));
const jn = (d) => C.journey(d, set().start, set().race_date);
const dayLabel = (d) => { const n = jn(d).day; return n > 0 ? `Day ${n}` : ''; };
const tickBox = (on) => h('i', { class: `box${on ? ' on' : ''}` }, on && icon('tick', INK, 20));

const X = make({ go, edit: (d, fn) => edit(d, fn), save, bar, today: () => today, weekStart: (d) => weekStart(d), editable, tickBox, win: (d) => win(d) });

const F = makeFilm({ go, edit: (d, fn) => edit(d, fn), save, bar, today: () => today, on, render: () => render(), swapTo });
const Show = makeShow({ go, edit: (d, fn) => edit(d, fn), save, bar, today: () => today, render: () => render() });
const Shop = makeShop({ state, DB, h, go, swapTo, bar, tickBox, share, edit: (...x) => edit(...x), mealsOf: (d) => mealsOf(d, isFast(d) || (d > today && !!state.plans[d]?.meals_fasting && !(state.plans[today]?.meals_fasting && !set().fasting))), steps: (l) => steps(l), today: () => today });
const Ch = makeChange({ go, save, bar, render: () => render() });

/* ================= ticking ================= */
function tickHabit(d, list, i) {
  const rec = DB.day(d); const was = C.kept(rec); const before = count(); popped = `${list}${i}`;
  edit(d, (r) => {
    r[list][i] = !r[list][i];
    r.snap ||= { three: set().three, tiny: tinyNow() }; // old days keep the words they had
  }).then(() => {
    const r = DB.day(d);
    if (!was && C.kept(r)) win(d, before);
    else if (r[list][i]) chime([660], set().sound);
  });
  popped = null;
}
function win(d) {
  const c = count();
  celebrate = true; chime([523, 659, 784, 1047], set().sound); render();
  document.querySelector('.cnt')?.classList.add('up');
  if (d < set().start) toast('Practice day done. Counting starts on day 1.');
  else if (C.isComeback(state.days, d, set().start)) toast(`Comeback bonus. Day ${c.total} in total.`);
  else toast(c.chain > 1 ? `Day kept. ${c.chain} in a row.` : 'Day kept. The chain has started.');
}
function habits(d, list) {
  const rec = DB.day(d); const items = list === 'tiny' ? tinyOf(d) : three(d); const can = editable(d) && !rec.closed; let next = d === today;
  return items.map((it, i) => {
    const on = rec[list][i]; const nx = !on && next; if (nx) next = false;
    return h('button', { class: `item${on ? ' done' : ''}${popped === list + i ? ' pop' : ''}`, role: 'checkbox', 'aria-checked': String(on), disabled: !can, onclick: () => tickHabit(d, list, i) },
      tickBox(on), h('span', { class: 'pv' }, h('b', {}, it.text), it.when && h('small', {}, it.when)), nx && can && h('i', { class: 'nx' }, 'Next'));
  });
}
// Mobility is written in the checklist, but it is training, so it lives with the training.
const isMob = (t) => /mobility/i.test(t); const mobOf = (d) => (state.plans[d]?.checklist || []).find((c) => isMob(c.text));
const mobOn = (d, c) => DB.day(d).extras.includes(c.text); const tickMob = (d, c) => { const o = mobOn(d, c); chime([660], set().sound && !o); return edit(d, (r) => { r.extras = o ? r.extras.filter((x) => x !== c.text) : [...r.extras, c.text]; }); };
function mobRow(d) {
  const c = mobOf(d); if (!c) return null; const o = mobOn(d, c); const st = (state.plans[d].training || []).some((x) => !C.isRest(x));
  return h('div', { class: `row${o ? ' done' : ''}` }, h('button', { class: 'go', onclick: () => go(`mobility/${d}`) }, h('time', {}, '10 min'), h('span', {}, h('b', {}, 'Mobility'), h('small', {}, st ? '6 moves. Do it before training' : '6 moves. Any time today'))), h('button', { class: 'end', role: 'checkbox', 'aria-checked': String(o), 'aria-label': 'Mobility done', disabled: d > today, onclick: () => tickMob(d, c) }, tickBox(o)));
}
function vMob(d) {
  const c = C.isDate(d) && mobOf(d); if (!c) return [bar('Mobility', 'cal'), h('div', { class: 'pad' }, h('p', {}, 'No mobility in the plan for this day.'))]; const L = c.how?.length ? c.how : MOBS; const o = mobOn(d, c);
  return [bar('Mobility', `day/${d}`), h('div', { class: 'pad grow' }, h('p', {}, h('span', { class: 'tm' }, '10 min'), `  ${C.fmtDate(d)}`), h('p', {}, 'Slow and easy. You feel a light pull, never pain. Do the moves in this order.'), h('button', { class: 'btn', onclick: () => guided({ title: 'Mobility', do: L }, () => { if (d <= today && !mobOn(d, c)) tickMob(d, c); toast('Mobility done.'); }) }, 'Guide me, step by step'), how1('The moves', L)),
    h('div', { class: 'wrap' }, d <= today && h('button', { class: o ? 'btn' : 'btn go', onclick: () => tickMob(d, c) }, o ? 'Done. Tap to undo' : 'I did it'))];
}
function extras(d) {
  const rec = DB.day(d); const plan = state.plans[d]; const can = d <= today;
  const coach = (plan?.checklist || []).filter((c) => !isMob(c.text)); const lost = rec.extras.filter((t) => !isMob(t) && !coach.some((c) => c.text === t)).map((text) => ({ text, how: [] }));
  const row = (text, sub, on, tap, more) => h('div', { class: 'row' }, h('button', { class: `item${on ? ' done' : ''}`, role: 'checkbox', 'aria-checked': String(on), disabled: !can, onclick: tap }, tickBox(on), h('span', { class: 'pv' }, h('b', {}, text), sub && h('small', {}, sub))), more);
  return [
    ...[...coach, ...lost].map((c) => row(c.text, '', rec.extras.includes(c.text), () => { chime([660], set().sound && !rec.extras.includes(c.text)); edit(d, (r) => { r.extras = r.extras.includes(c.text) ? r.extras.filter((x) => x !== c.text) : [...r.extras, c.text]; }); },
      c.how?.length ? h('button', { class: 'end', 'aria-label': `How to do: ${c.text}`, onclick: () => sheet(c.text, () => (c.how.some(move) ? howList(c.how) : steps(c.how))) }, icon('chev', '#a89f8b')) : null)),
    ...rec.manual.filter((m) => m.type === 'task').map((m) => row(m.text, m.time ? C.t12(m.time) : 'Added by me', !!m.done, () => { chime([660], set().sound && !m.done); edit(d, (r) => { const x = r.manual.find((q) => q.id === m.id); x.done = !x.done; }); },
      h('button', { class: 'end', 'aria-label': `Remove ${m.text}`, onclick: () => remove(d, m) }, icon('dash', '#a89f8b')))),
  ];
}
const remove = (d, m) => ask('Remove this?', m.text, 'Remove', () => { edit(d, (r) => { r.manual = r.manual.filter((x) => x.id !== m.id); }); if (['session', 'meal'].includes(route()[0])) go(`day/${d}`); });
const steps = (l) => (l?.length > 1 ? h('ol', {}, l.map((x) => h('li', {}, x))) : h('p', {}, l?.[0] || ''));

/* ================= header and road ================= */
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let walk = 93; const EDGE = Array.from({ length: 70 }, (_, i) => [i / 69 * 400, (walk = Math.max(90, Math.min(96, walk + (rnd() - .5) * 2.6))), rnd() * .9]);
function paper() {
  const pts = (k) => `0,0 400,0 ${[...EDGE].reverse().map(([x, y, e]) => `${x.toFixed(1)},${(y + k * (1 + e)).toFixed(1)}`).join(' ')}`;
  return s('svg', { class: 'paper', viewBox: '0 0 400 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' },
    s('defs', {}, s('filter', { id: 'g', x: 0, y: 0, width: '100%', height: '100%' }, s('feTurbulence', { type: 'fractalNoise', baseFrequency: '.75', numOctaves: 2, seed: 4 }), s('feColorMatrix', { values: '0 0 0 0 .94 0 0 0 0 .9 0 0 0 0 .82 0 0 0 .55 -.2' })), s('clipPath', { id: 'k' }, s('polygon', { points: pts(0) }))),
    s('polygon', { points: pts(1), fill: '#8d8470' }), s('g', { 'clip-path': 'url(#k)' }, s('rect', { width: 400, height: 100, fill: '#25221c' }), s('rect', { width: 400, height: 100, filter: 'url(#g)', opacity: '.3' })));
}
function road() {
  const st = set(); if (!st.race_date) return null;
  const W = 353; const km = jn(today).km; const x = (k) => 5 + (W - 10) * k / 100; const me = x(km);
  return s('svg', { viewBox: `0 0 ${W} 44`, 'aria-hidden': 'true' },
    s('line', { x1: 5, x2: W - 5, y1: 24, y2: 24, stroke: '#4a453a', 'stroke-width': 8, 'stroke-linecap': 'round' }), s('line', { x1: 5, x2: W - 5, y1: 24, y2: 24, stroke: '#25221c', 'stroke-width': 1.5, 'stroke-dasharray': '7 7' }),
    km > 0 && s('line', { x1: 5, x2: me, y1: 24, y2: 24, stroke: '#C9A957', 'stroke-width': 8, 'stroke-linecap': 'round' }),
    ...st.finish_lines.filter((f) => f.date >= st.start && f.date <= st.race_date).map((f) => { const fx = Math.min(W - 6, x(C.kmAt(f.date, st.start, st.race_date))); return s('path', { d: `M${fx} 20V7l9 3.5-9 3.5`, fill: f.date < today ? '#C9A957' : '#a89f8b', stroke: f.date < today ? '#C9A957' : '#a89f8b', 'stroke-width': 1.5, transform: fx > W - 14 ? `translate(${2 * fx} 0) scale(-1 1)` : '' }); }),
    s('circle', { cx: Math.max(9, Math.min(W - 9, me)), cy: 24, r: 8, fill: '#EFE6D2', stroke: '#C9A957', 'stroke-width': 3 }));
}
function header() {
  const st = set(); const j = jn(today); const pre = j.day < 1;
  const big = pre ? (j.day === 0 ? 'TOMORROW' : `IN ${1 - j.day} DAYS`) : `DAY ${j.day}`;
  const line = st.lines.length ? st.lines[((C.diffDays('2026-01-01', today) % st.lines.length) + st.lines.length) % st.lines.length] : '';
  return hold(h('header', { class: 'head' }, paper(),
    h('div', { class: 'top' }, h('span', {}, st.brand ? `${C.fmtDate(today, { weekday: 'short', day: 'numeric', month: 'long' })} · ${st.brand}` : C.fmtDate(today)), eye()),
    h('div', { class: 'nums' }, h('h1', { class: `dayno${big.length > 7 ? ' long xl' : big.length > 6 ? ' long' : ''}` }, big),
      st.race_date && j.left >= 0 ? h('div', { class: 'left' }, h('b', {}, j.left === 0 ? 'Today' : `${j.left} day${j.left === 1 ? '' : 's'}`), pre ? `to ${st.race_name || 'the race'}` : j.left === 0 ? st.race_name || 'race day' : `to ${st.race_name || 'the race'}`) : null),
    st.race_date ? h('button', { class: 'road', 'aria-label': `The road: ${Math.round(j.km)} of 100`, onclick: () => go('road') }, road()) : null,
    line && h('p', { class: 'line' }, line)), () => Show.start(false));
}

/* ================= prayers: a quiet tick, nothing more ================= */
const PS = { ontime: 'On time', late: 'Later', made: 'Made up' };
function prayers(d) {
  const rec = DB.day(d); const times = C.prayerTimes(d, set().adjust); const n = now(); const nextKey = d === today ? times.find((p) => p.at > n)?.key : null; const can = d <= today;
  const choose = (p) => sheet(p.name, (close) => [...Object.entries(PS).map(([k, t]) => h('button', { class: `btn${rec.prayers[p.key] === k ? ' go' : ' quiet'}`, onclick: () => { close(); edit(d, (r) => { r.prayers[p.key] = k; }); } }, t)), h('button', { class: 'txt', onclick: () => { close(); edit(d, (r) => { delete r.prayers[p.key]; }); } }, 'Clear')]);
  return h('div', { class: 'pr' }, times.map((p) => {
    const v = rec.prayers[p.key]; let hold; let held = false;
    const off = () => clearTimeout(hold);
    return h('button', {
      class: `p${p.key === nextKey ? ' next' : ''}`, disabled: !can, 'aria-label': `${p.name}, ${C.t12(C.clock(p.at))}, ${v ? PS[v] : 'not marked'}`,
      onpointerdown: () => { held = false; hold = setTimeout(() => { held = true; choose(p); }, 480); }, onpointerup: off, onpointerleave: off, onpointercancel: off, oncontextmenu: (e) => e.preventDefault(),
      onclick: () => { if (held) return; if (v) choose(p); else edit(d, (r) => { r.prayers[p.key] = 'ontime'; }); },
    }, h('b', {}, p.name), h('em', { lang: 'ar', dir: 'rtl' }, p.ar), h('span', {}, C.t12(C.clock(p.at), false)),
    h('i', { class: `c${v ? { ontime: ' on', late: ' late', made: ' made' }[v] : ''}` }, v && icon({ ontime: 'tick', late: 'late', made: 'made' }[v], v === 'ontime' ? INK : '#3FBF6B', 18)));
  }));
}

/* ================= food and training ================= */
// My real day: when I wake and when I sleep. One day can be different.
const spanOf = (d) => {
  const t = set().dayTimes; const own = DB.day(d).span || {}; const p = state.plans[d]?.day_times || {}; const w = own.wake || p.wake || (C.isTime(t.wake) ? t.wake : C.hhmm(C.mins(C.clock(C.prayerTimes(d, set().adjust)[0].at)) + t.after)); const e = early(d);
  const bite = (state.plans[d]?.meals || []).some((m) => /^pre-run bite/i.test(m.name)) ? 45 : 30; return { wake: w, up: !own.wake && e && C.mins(w) > e - bite ? C.hhmm(e - bite) : w, sleep: own.sleep || p.sleep || t.sleep, home: !own.sleep && endOf(d) > C.dayMins(p.sleep || t.sleep), free: !own.wake && !p.wake && endOf(C.addDays(d, -1)) > 1440 };
};
// When the last training of a day ends, in minutes. More than 1440 means after midnight.
const endOf = (d) => Math.max(0, ...sessions(d).list.filter((x) => !C.isRest(x) && C.isTime(x.time) && !x.early).map((x) => C.mins(x.time) + (x.minutes || 0)));
// Morning training: the first minute of it, or nothing.
const early = (d) => { const l = sessions(d).list.filter((x) => !C.isRest(x) && C.isTime(x.time) && C.mins(x.time) < 600 && C.mins(x.time) > 120).map((x) => C.mins(x.time)); return l.length ? Math.min(...l) : null; };
// The run that the food of a day was written for: when the plan starts it, and when I start it.
const runOf = (d) => { const P = state.plans[d]; const f = (P?.meals || []).find((m) => /^during the r/i.test(m.name) && C.isTime(m.time)); if (!f) return null; const p = (P.training || []).find((x) => x.time === f.time); const x = p && sessions(d).list.find((q) => q.title === p.title && !q.id); return { from: f.time, to: C.isTime(x?.time) ? x.time : f.time, title: p?.title }; };
const isFast = (d) => set().fasting && state.plans[d]?.meals_fasting;
const mealsOf = (d, fasting = isFast(d)) => {
  const P = state.plans[d]; const fast = fasting && P?.meals_fasting; const base = fast || P?.meals || []; const own = DB.day(d).mealTimes || {}; const sp = spanOf(d); const T = base.map((m) => m.time); const flex = !fast && (set().dayTimes.on || DB.day(d).span) && d !== set().race_date;
  const run = !fast && runOf(d); const tied = run ? C.withRun(base, run.from, run.to) : []; let bite = -1; let S = T;
  if (flex && !run && !sp.free) S = C.spreadMeals(T, sp.wake, sp.sleep);
  // On a day with a long morning run, only the meals after it follow my evening.
  if (flex && run && C.mins(run.to) < 720) { const free = T.map((t, i) => (tied[i] || !C.isTime(t) ? null : C.dayMins(t))).filter((x) => x !== null); const a = Math.min(...free); const b = Math.max(...free); const last = C.dayMins(sp.sleep) - 120; if (free.length > 1 && Math.abs(b - last) > 10 && last - a > 240) S = T.map((t, i) => (tied[i] || !C.isTime(t) ? t : C.hhmm(Math.round((a + ((C.dayMins(t) - a) / (b - a)) * (last - a)) / 5) * 5))); }
  // A small bite comes 15 minutes before early training, not in the middle of it.
  const e = !run && (S !== T || (!fast && set().dayTimes.on)) ? early(d) : null; const tm = S.filter(C.isTime).map(C.dayMins).sort((x, y) => x - y); if (e && tm.length > 2 && tm[0] > e - 15 && (tm[1] - tm[0] <= 170 || base.some((m, i) => C.isTime(S[i]) && C.dayMins(S[i]) === tm[0] && /before (the|a|your) (long )?run/i.test(m.name)))) { const i = S.findIndex((t) => C.isTime(t) && C.dayMins(t) === tm[0]); if ((base[i].ingredients || []).length <= 3 && base[i].prep_minutes <= 5) { S = [...S]; S[i] = C.hhmm(e - 15); bite = i; } }
  return [...base.map((m, i) => { const mine = own[m.name]; const k = tied[i]; return { ...m, ...C.resolveTime(d, mine || k?.time || S[i], set().adjust), ...(mine ? {} : k ? { early: k.early, ...(k.late ? { late: C.dayMins(k.time) < 1440 } : {}) } : { early: i === bite && e < 255 }) }; }), ...DB.day(d).manual.filter((m) => m.type === 'meal').map((m) => ({ ...m, name: m.text, ...C.resolveTime(d, m.time, set().adjust) }))].sort((x, y) => C.order(x) - C.order(y));
};
const eaten = (d, m) => DB.day(d).meals.includes(m.name);
const tapMeal = (d, m) => { chime([660], set().sound && !eaten(d, m)); edit(d, (r) => { r.meals = r.meals.includes(m.name) ? r.meals.filter((x) => x !== m.name) : [...r.meals, m.name]; }); };
const mealTick = (d, m) => h('button', { class: 'end', role: 'checkbox', 'aria-checked': String(eaten(d, m)), 'aria-label': `Ate ${m.name}`, disabled: d > today, onclick: (e) => { e.preventDefault(); e.stopPropagation(); tapMeal(d, m); } }, tickBox(eaten(d, m)));
const sessions = (d) => {
  const x = sessionsOf(state.plans[d], DB.day(d)); const own = DB.day(d).times || {}; const big = x.list.some((q) => !C.isRest(q) && q.minutes >= 180); const u = d !== set().race_date && !big && set().usual[C.weekday(d)]; const at = x.list.filter((q) => !q.id && !C.isRest(q) && C.isTime(q.time)).map((q) => C.mins(q.time)); const first = Math.min(...at);
  // My own time for a weekday wins, but never on a day with a run of 3 hours or more: that time has a reason. A second session keeps its distance from the first one.
  const mine = (q) => (!u || q.kind === 'rest' || q.id ? '' : C.isTime(q.time) && at.length ? C.hhmm(C.mins(u) + C.mins(q.time) - first) : u);
  x.list = x.list.map((q) => { const t = (!q.id && own[q.title]) || (set().fasting && q.time_fasting) || mine(q) || q.time || ''; return { ...q, ...C.resolveTime(d, t, set().adjust), early: C.isTime(t) && !C.isRest(q) && C.mins(t) >= 120 && C.mins(t) < 240 }; }).sort((m, n) => C.order(m) - C.order(n)); return x;
};
const DONE = { done: 'Done', short: 'Short version done', not: 'Not done' };
const sKey = (x) => encodeURIComponent(x.id || x.title);
const sub = (x) => (x.log ? DONE[x.log.status] : C.isRest(x) && x.kind === 'rest' ? 'Rest counts as done' : [x.km && `${x.km} km`, x.minutes && `${x.minutes} min`, x.effort && x.effort.split(/[,.(]/)[0]].filter(Boolean).join(', '));
function sessionRow(d, x, ap) {
  const did = x.log && x.log.status !== 'not';
  return h('div', { class: `row${did ? ' done' : ''}` }, x.kind === 'rest' ? h('span', { class: 'tb' }, h('time', {}, 'Rest')) : h('button', { class: 'tb', 'aria-label': `Change the time: ${x.title}`, onclick: () => timeSheet(d, x) }, h('time', { class: x.time ? '' : 'none' }, x.time ? C.t12(x.time, false) : 'Time')), h('button', { class: 'go nt', onclick: () => go(`session/${d}/${sKey(x)}`) }, h('span', { class: 'pv' }, h('b', {}, x.title), h('small', {}, sub(x)))), h('span', { class: 'end' }, did ? tickBox(true) : icon('chev', '#a89f8b')));
}
function planRows() {
  const d = today; const T = [mobRow(d)].filter(Boolean); const meals = mealsOf(d); const t = C.dayMins(C.clock(now())); const { list } = sessions(d);
  const m = meals.find((x) => !eaten(d, x) && C.order(x) >= t - 60) || meals.find((x) => !eaten(d, x)); const rows = [];
  if (m) rows.push([C.order(m), h('div', { class: 'row' }, h('button', { class: 'tb', 'aria-label': `Change the time: ${m.name}`, onclick: () => mealTime(d, m) }, h('time', {}, m.time ? C.t12(m.time, false) : 'Time')), h('button', { class: 'go nt', onclick: () => go(mealPath(d, m)) }, h('span', { class: 'pv' }, h('b', {}, m.name), h('small', {}, [m.prep_minutes ? `${m.prep_minutes} min` : '', m.pack_for_work ? 'Pack it for work' : ''].filter(Boolean).join(', ')))), mealTick(d, m))]);
  else if (meals.length) rows.push([9999, h('div', { class: 'row done' }, h('button', { class: 'go nt', onclick: () => go(`day/${d}`) }, h('b', {}, 'All meals done')))]);
  for (const x of list) T.push(sessionRow(d, x));
  const mp = state.plans[d]?.meal_prep; const cook = mp?.do_today && [h('div', { class: 'sec' }, h('h2', {}, 'Meal prep today'), h('button', { class: 'add', onclick: () => Shop.open(d) }, 'Shopping list')), h('div', { class: 'rows' }, h('div', { class: 'row' }, h('button', { class: 'go nt', onclick: () => go(`day/${d}`) }, h('span', { class: 'pv' }, h('b', {}, mp.makes || 'Cook for the next days'))), h('span', { class: 'end' }, icon('chev', '#a89f8b'))))];
  if (!rows.length && !T.length && cook) return cook;
  if (!rows.length && !T.length) return h('div', { class: 'rows' }, h('div', { class: 'row' }, h('button', { class: 'go nt', onclick: () => go('import') }, h('small', {}, 'No plan yet for today')), h('span', { class: 'end' }, icon('chev', '#a89f8b'))));
  const all = (n) => h('button', { class: 'add', onclick: () => go(`day/${d}`) }, n);
  return [T.length ? [h('div', { class: 'sec' }, h('h2', {}, 'Training'), all('Full day')), h('div', { class: 'rows' }, T)] : null, F.card(d), F.must(d), rows.length ? [h('div', { class: 'sec' }, h('h2', {}, 'Next meal'), all(`All ${meals.length} meals`)), h('div', { class: 'rows' }, rows.map((r) => r[1])), dayRow(d)] : null, cook || null];
}

/* ================= TODAY ================= */
function vToday() {
  const rec = DB.day(today); const c = count(); const isKept = C.kept(rec); const min = rec.mode === 'min';
  const dock = (btn) => h('div', { class: 'dock' }, h('div', { class: 'cnt' }, h('div', {}, h('b', {}, c.chain), 'chain'), h('div', {}, h('b', {}, c.total), 'total days'), on('repair') && c.bank > 0 && h('div', {}, h('b', { class: 'gd' }, c.bank), c.bank > 1 ? 'repairs' : 'repair')), btn);
  if (rec.closed) {
    const tm = C.addDays(today, 1);
    return [header(), h('div', { class: 'wrap grow' }, h('div', { class: 'note' }, h('b', {}, 'Day closed.')), tomorrow(tm)),
      h('div', { class: 'wrap' }, h('button', { class: 'txt', onclick: () => edit(today, (r) => { r.closed = false; }) }, 'Open today again')), dock(h('button', { class: 'btn', onclick: () => go(`day/${tm}`) }, 'See tomorrow'))];
  }
  const y = C.addDays(today, -1); const notes = [];
  if (c.repaired) notes.push(h('div', { class: 'note' }, h('b', {}, 'A repair saved your chain.'), h('p', {}, `You have ${c.bank} left.`)));
  if (!set().configured && !Object.keys(state.plans).length) notes.push(h('div', { class: 'note' }, h('b', {}, 'Start here'), h('p', {}, 'Import your plan file.'), h('button', { class: 'btn go', onclick: () => go('import') }, 'Import my plan')));
  if (c.missedYesterday && !c.repaired && !isKept) {
    const open = C.yesterdayOpen(now(), today, set().adjust);
    if (c.total && c.last < y) notes.push(h('div', { class: 'note' }, h('b', {}, `Welcome back. Day ${c.total} in total.`),
      open && c.rescue > 1 && h('p', {}, `Did you do it yesterday? You can fill it in until ${C.t12(C.clock(C.prayerTimes(today, set().adjust)[3].at))}, and your chain comes back.`),
      open && h('button', { class: 'btn', onclick: () => go(`day/${y}`) }, 'Fill in yesterday'), !min && h('button', { class: 'btn go', onclick: () => setMin(true) }, 'Start small: minimum day')));
    else if (!min) notes.push(h('div', { class: 'note' }, h('b', {}, 'Start small today.'), h('button', { class: 'btn go', onclick: () => setMin(true) }, 'Take a minimum day')));
  }
  const old = set().lastBackup || set().firstUse;
  if (old && C.diffDays(old, today) >= 7) notes.push(h('div', { class: 'row' }, h('button', { class: 'go nt', onclick: () => go('backup') }, h('small', {}, 'Time for your weekly backup')), h('span', { class: 'end' }, icon('chev', '#a89f8b'))));
  const extra = extras(today);
  return [header(), prayers(today), h('div', { class: 'wrap grow' }, notes,
    min ? h('div', { class: 'rows' }, h('div', { class: 'row' }, h('button', { class: 'go nt', onclick: () => go(`day/${today}`) }, h('small', {}, 'Training and food')), h('span', { class: 'end' }, icon('chev', '#a89f8b')))) : null, min && F.card(today), min && F.must(today), !min && planRows(), X.top(today), X.mission(today),
    h('div', { class: 'sec' }, h('h2', {}, min ? '3 tiny things' : 'My 3 things'), h('button', { class: 'add', onclick: () => addSheet(today) }, icon('plus', '#3FBF6B', 18), 'Add')),
    habits(today, min ? 'tiny' : 'ticks'), X.end(today), !min && X.mid(today),
    !min && extra.length ? [h('div', { class: 'sec' }, h('h2', {}, 'Also today')), extra] : min ? extras(today).slice((state.plans[today]?.checklist || []).filter((c) => !isMob(c.text)).length) : null, !notes.length && !min && X.suggest(today)),
  dock(isKept ? h('button', { class: 'btn go', onclick: closeDay }, 'Close my day')
    : min ? h('button', { class: 'btn quiet', onclick: () => setMin(false) }, 'Back to full day') : h('button', { class: 'btn', onclick: () => setMin(true) }, 'Minimum day'))];
}
function tomorrow(d) {
  const { list } = sessions(d); const m = mealsOf(d).filter((x) => x.pack_for_work);
  return [h('div', { class: 'sec' }, h('h2', {}, 'Tomorrow')), h('div', { class: 'rows' }, list.map((x) => sessionRow(d, x)), m.map((x) => h('div', { class: 'row' }, h('span', { class: 'pv' }, h('b', {}, `Pack: ${x.name}`)))), !list.length && !m.length && h('div', { class: 'row' }, h('small', {}, 'No plan for tomorrow')))];
}
const setMin = (on) => edit(today, (r) => { r.mode = on ? 'min' : 'full'; if (on) r.ticks.forEach((t, i) => { if (t) r.tiny[i] = true; }); });
const closeDay = () => { chime([784, 523], set().sound); edit(today, (r) => { r.closed = true; }); scrollTo(0, 0); };

/* ================= add by hand ================= */
const KINDS = [['run', 'Run'], ['walk', 'Walk'], ['bike', 'Bike'], ['swim', 'Swim'], ['strength', 'Strength'], ['sport', 'Sport']];
function addSheet(d) {
  let type = 'task'; let kind = 'run';
  sheet('Add', (close) => {
    const box = h('div');
    const draw = () => {
      const text = h('input', { type: 'text', maxlength: 120, id: 'at', enterkeyhint: 'done', autocomplete: 'off' }); const time = h('input', { type: 'time', id: 'tt' }); const min = h('input', { type: 'number', inputmode: 'numeric', min: 1, max: 900, id: 'mm' });
      const label = { task: 'What is it?', training: 'Name', meal: 'Meal', moment: 'What happened? You can send it in the week for your editor.' }[type];
      const add = () => {
        const t = text.value.trim() || (type === 'training' ? KINDS.find((k) => k[0] === kind)[1] : ''); if (!t) { text.focus(); return; }
        const id = `m${Date.now()}`; close();
        edit(d, (r) => { if (type === 'moment') r.moments.push({ id, text: t, at: time.value }); else r.manual.push({ id, type, text: t, time: time.value, ...(type === 'training' ? { kind, minutes: Number(min.value) || 0 } : {}) }); })
          .then(() => toast(type === 'moment' ? 'Saved for your editor' : 'Added. It never breaks your chain.'));
      };
      text.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
      if (type === 'moment') time.value = C.clock(now());
      box.replaceChildren(...[h('div', { class: 'seg' }, [['task', 'Task'], ['training', 'Training'], ['meal', 'Meal'], ['moment', 'Video']].map(([k, n]) => h('button', { class: type === k ? 'on' : '', 'aria-pressed': String(type === k), onclick: () => { type = k; draw(); } }, n))),
        type === 'training' && h('div', { class: 'ten kinds' }, KINDS.map(([k, n]) => h('button', { class: kind === k ? 'on' : '', onclick: () => { kind = k; draw(); } }, n))),
        h('label', { for: 'at' }, label), text, h('div', { class: type === 'training' ? 'two' : '' }, h('div', {}, h('label', { for: 'tt' }, type === 'moment' ? 'Time' : 'Time, if you want'), time), type === 'training' && h('div', {}, h('label', { for: 'mm' }, 'Minutes'), min)), h('br'), h('button', { class: 'btn go', onclick: add }, 'Add')].filter(Boolean));
    };
    draw(); return box;
  });
}

/* ================= one session ================= */
const MOB = { name: '10 min mobility' };
const MOBS = ['Cat-cow, 8 slow times. 1 minute', "World's greatest stretch, 4 on each side. 2 minutes", '90/90 hip switches, 8 times. 1 minute', 'Knee-to-wall ankle rocks, 10 on each side. 2 minutes', 'Leg swings, 10 each way, both legs. 2 minutes', 'Hamstring floss, 10 on each side. 2 minutes'];
const mobility = () => howList(MOBS);
const howList = (l) => l.map((q) => { const g = move(q); return g ? h('details', {}, h('summary', {}, h('b', {}, q)), h('div', { class: 'in' }, moveView(g))) : h('p', { class: 'ln' }, q); });
const figBlock = (g) => h('details', { class: 'how' }, h('summary', {}, figure(g.fig), h('span', {}, h('b', {}, g.name), h('small', {}, 'Steps'))), h('div', { class: 'in' }, moveView(g).slice(1)));
// One exercise at a time, with a timer for holds.
function guided(x, end) {
  const L = [...(x.warm_up || []), ...(x.do || [])]; let i = 0; let iv;
  sheet(x.title, (close) => { const box = h('div'); const draw = () => {
    clearInterval(iv); const q = L[i]; const g = move(q); const hold = q.match(/(\d+) s\b/); const t = hold && h('button', { class: 'btn', onclick: () => { let n = +hold[1]; clearInterval(iv); chime([660], set().sound); t.textContent = n; iv = setInterval(() => { n--; if (!t.isConnected) return clearInterval(iv); t.textContent = n > 0 ? n : 'Done. Again?'; if (n <= 0) { clearInterval(iv); chime([523, 784], set().sound); } }, 1000); } }, `Start ${hold[1]} seconds`);
    box.replaceChildren(...[h('p', {}, `${i + 1} of ${L.length}`), h('b', { class: 'gt' }, q), ...(g ? moveView(g, plain(q)).filter(Boolean) : /10 min mobility/i.test(q) ? mobility() : []), t, h('div', { class: 'duo' }, i ? h('button', { class: 'btn quiet', onclick: () => { i--; draw(); } }, 'Back') : h('span'), h('button', { class: 'btn go', onclick: () => { if (i === L.length - 1) { close(); chime([523, 659, 784], set().sound); if (end) end(); else toast('Well done. Now tap "I trained".'); } else { i++; draw(); } } }, i === L.length - 1 ? 'Finish' : 'Next'))].filter(Boolean)); box.closest('dialog')?.scrollTo(0, 0); }; draw(); return box; });
}
const mealPath = (d, m) => `meal/${d}/${encodeURIComponent(m.id || m.name)}`;
function vMeal(d, key) {
  const k = decodeURIComponent(key || ''); const m = C.isDate(d) && mealsOf(d).find((x) => (x.id || x.name) === k); if (!m) return [bar('Meal', 'cal'), h('div', { class: 'pad' }, h('p', {}, 'This meal is not in the plan any more.'))];
  const R = C.runFood(m.name) && /^(pre|during)/i.test(m.name) ? [] : recipes(m); const box = (m.how || []).some((x) => /\bbox\b|microwave/i.test(x)) || m.pack_for_work; let pd = null; for (let i = 0; i < 7 && !pd; i++) { const q = C.addDays(d, -i); if (state.plans[q]?.meal_prep?.do_today) pd = q; }
  return [bar(m.name, `day/${d}`), h('div', { class: 'pad grow' }, h('p', {}, h('span', { class: 'tm' }, m.time ? C.t12(m.time) : ''), m.prep_minutes ? `  Takes ${m.prep_minutes} min` : ''),
    m.ingredients?.length ? [h('h2', {}, 'What you need'), h('ul', { class: 'need' }, m.ingredients.map((g) => h('li', {}, g)))] : null, m.how?.length ? [h('h2', {}, 'What to do'), steps(m.how)] : null,
    box && pd ? h('div', { class: 'row' }, h('button', { class: 'go nt', onclick: () => go(`day/${pd}`) }, h('span', {}, h('b', {}, 'Cooked on meal prep day'), h('small', {}, C.fmtDate(pd)))), h('span', { class: 'end' }, icon('chev', '#a89f8b'))) : null,
    R.length ? [h('h2', {}, box ? 'No box ready? Cook it' : 'How to cook each part'), R.map((r, i) => { const e = h('details', {}, h('summary', {}, h('span', {}, h('b', {}, r.name), h('small', {}, `About ${r.min} min`))), h('div', { class: 'in' }, steps(r.steps))); if (!i && !box) e.open = true; return e; }), null] : null),
  h('div', { class: 'wrap' }, d <= today && h('button', { class: eaten(d, m) ? 'btn' : 'btn go', onclick: () => tapMeal(d, m) }, eaten(d, m) ? 'Eaten. Tap to undo' : 'I ate it'), m.id && h('button', { class: 'txt', onclick: () => remove(d, m) }, 'Remove'))];
}
const how1 = (t, l) => (l?.length ? [h('h2', {}, t), l.map((q) => { const g = move(q) || (/10 min mobility/i.test(q) && MOB); return g ? h('div', { class: 'row' }, h('button', { class: 'go nt pic', onclick: () => sheet(g.name, () => g === MOB ? mobility() : moveView(g, plain(q) || q)) }, g !== MOB && h('span', { class: 'mini' }, figure(g.fig)), h('span', {}, h('b', {}, q), '')), h('span', { class: 'end' }, icon('chev', '#a89f8b'))) : h('p', { class: 'ln' }, q); })] : null);
// A few taps after the session. Everything is optional and saves by itself.
function feedbackBox(d, x) {
  const same = (q) => q.title === x.log.title && q.time === x.log.time && q.manualId === x.log.manualId; const f = x.log.fb || {}; const not = x.log.status === 'not'; let t;
  const put = (fn) => edit(d, (r) => { const l = r.logs.find(same); if (l) fn(l); });
  const pick = (k, l) => h('div', { class: 'ten kinds', role: 'group' }, l.map((v) => h('button', { class: f[k] === v ? 'on' : '', 'aria-pressed': String(f[k] === v), onclick: () => put((q) => { q.fb = { ...q.fb, [k]: f[k] === v ? '' : v }; }) }, v)));
  const many = (k, l) => h('div', { class: 'ten kinds', role: 'group' }, l.map((v) => { const on = (f[k] || []).includes(v); return h('button', { class: on ? 'on' : '', 'aria-pressed': String(on), onclick: () => put((q) => { const w = q.fb?.[k] || []; q.fb = { ...q.fb, [k]: on ? w.filter((z) => z !== v) : [...w, v] }; }) }, v); }));
  const line = (id, label, val, fn) => [h('label', { for: id }, label), h('input', { id, type: 'text', maxlength: 300, value: val || '', autocomplete: 'off', oninput: (e) => { const v = e.target.value; const l = DB.day(d).logs.find(same); if (!l) return; fn(l, v.trim()); clearTimeout(t); t = setTimeout(() => DB.saveDay(d, DB.day(d)).catch(() => toast('Could not save')), 250); } })];
  return h('section', { class: 'fbk' }, h('h2', {}, 'Feedback'), not ? [h('label', {}, 'What got in the way?'), many('why', BLOCK)] : [h('label', {}, 'Body'), pick('body', BODY), h('label', {}, 'Energy left at the end'), pick('left', LEFT), h('label', {}, 'What was hard?'), many('hard', hardOf(x.kind)), line('fb', 'Best moment', f.best, (l, v) => { l.fb = { ...l.fb, best: v }; })], line('ln', 'Note for my coach', x.log.note, (l, v) => { l.note = v; }));
}
// The food that belongs to this run, on the page of the run.
const runRows = (d, x) => { if (isFast(d) || !x.title || runOf(d)?.title !== x.title) return null; const l = mealsOf(d).filter((m) => C.runFood(m.name)); return l.length > 0 && [h('h2', {}, 'Food for this run'), h('div', { class: 'rows' }, l.map((m) => h('div', { class: 'row' }, h('button', { class: 'go nt', onclick: () => go(mealPath(d, m)) }, h('span', { class: 'rf' }, h('b', {}, `${C.t12(m.time)}, ${m.name.toLowerCase()}`), h('small', {}, (m.ingredients || []).join(', ')))), h('span', { class: 'end' }, icon('chev', '#a89f8b')))))]; };
function vSession(d, key) {
  const { list } = sessions(d); const x = list.find((q) => sKey(q) === key || (q.id || q.title) === decodeURIComponent(key || ''));
  if (!C.isDate(d) || !x) return [bar('Training', 'cal'), h('div', { class: 'pad' }, h('p', {}, 'This session is not in the plan any more.'))];
  const isT = tired[d + key]; const block = (t, v) => (v && v.length ? [h('h2', {}, t), Array.isArray(v) ? steps(v) : h('p', {}, v)] : null);
  const KG = kindGuide(x); const work = (x.do || []).filter(move);
  const lines = how1;
  const jm = C.weekday(d) === 5 && x.time && !C.isRest(x) && C.prayerTimes(d, set().adjust)[1].at; const rest = x.kind === 'rest';
  return [bar(x.title, `day/${d}`), h('div', { class: 'pad grow' },
    h('p', {}, h('span', { class: 'tm' }, x.time ? C.t12(x.time) : rest ? 'Rest day' : 'No time yet'), `  ${C.fmtDate(d)}`, x.minutes ? `, ${x.minutes} min` : ''),
    jm && !x.log && clashes(x, C.mins(C.clock(jm))) && h('div', { class: 'note stop' }, h('b', {}, `This overlaps Jumu'ah (${C.t12(C.clock(jm))}).`), h('button', { class: 'btn', onclick: () => timeSheet(d, x) }, 'Change the time')),
    x.log && h('div', { class: 'note' }, h('b', {}, DONE[x.log.status]), h('p', {}, [x.log.minutes && `${x.log.minutes} min`, x.log.km && `${x.log.km} km`, x.log.effort && `effort ${x.log.effort} of 10`, x.log.pain > 0 && `pain ${x.log.pain} of 10`].filter(Boolean).join(', ')), h('button', { class: 'txt', onclick: () => logSheet(d, x, isT) }, 'Change')), x.log && feedbackBox(d, x),
    isT ? [h('div', { class: 'note' }, h('b', {}, 'Tired day'), h('p', {}, x.if_tired)), h('button', { class: 'txt', onclick: () => { tired = {}; render(); } }, 'Show the full session')]
      : [block('Why', x.why), KG && !rest && figBlock(KG), work.length ? h('button', { class: 'btn', onclick: () => guided(x) }, 'Guide me, step by step') : null, lines('Warm-up', x.warm_up), lines('What to do', x.do), runRows(d, x), block('How hard', x.effort)],
    x.stop_if && h('div', { class: 'note stop' }, h('b', {}, 'Stop if'), h('p', {}, x.stop_if))),
  h('div', { class: 'wrap' }, d <= today && !rest && !x.log && h('button', { class: 'btn go', onclick: () => logSheet(d, x, isT) }, 'I trained'), d <= today && !rest && !x.log && h('button', { class: 'btn quiet', onclick: () => logSheet(d, x, 'not') }, 'I did not train'),
    x.if_tired && !isT && !x.log && h('button', { class: 'btn', onclick: () => { tired = { [d + key]: true }; render(); scrollTo(0, 0); } }, 'I am tired today'),
    !rest && !x.log && h('button', { class: 'txt', onclick: () => timeSheet(d, x) }, x.time ? 'Change the time' : 'Set the time for this day'), !rest && !x.time && h('button', { class: 'txt', onclick: () => go('times') }, 'Set my usual times'), x.id && h('button', { class: 'txt', onclick: () => remove(d, x) }, 'Remove this session'))];
}
// One time picker for training and food: any time, some minutes earlier or later, or after a prayer.
function pickTime(title, d, value, buttons) {
  sheet(title, (close) => {
    const t = h('input', { type: 'time', value, 'aria-label': 'New time' }); const add = (n) => { t.value = C.hhmm(C.mins(C.isTime(t.value) ? t.value : C.clock(now())) + n); };
    return [t, h('div', { class: 'ten kinds four' }, [-30, -15, 15, 30].map((n) => h('button', { onclick: () => add(n) }, `${n > 0 ? '+' : ''}${n} min`))), h('label', {}, 'After'), h('div', { class: 'ten kinds' }, C.prayerTimes(d, set().adjust).map((p) => h('button', { onclick: () => { t.value = C.hhmm(Math.ceil((C.mins(C.clock(p.at)) + (p.name.startsWith('J') ? 60 : 30)) / 5) * 5); } }, p.name))), h('br'),
      buttons.map(([n, fn], i) => h('button', { class: i ? 'btn' : 'btn go', onclick: () => { if (!C.isTime(t.value)) { toast('Choose a time first.'); return; } close(); fn(t.value); } }, n))];
  });
}
function timeSheet(d, x) {
  const w = C.fmtDate(d, { weekday: 'long' }); pickTime(x.title, d, x.time, [['Only this day', (t) => edit(d, (r) => { if (x.id) r.manual.find((m) => m.id === x.id).time = t; else r.times[x.title] = t; })], ...(x.id || d === set().race_date ? [] : [[`Every ${w}`, (t) => { edit(d, (r) => { delete r.times[x.title]; }).then(() => save(DB.saveSettings({ usual: { ...set().usual, [C.weekday(d)]: t } }))); }]])]);
}
const mealTime = (d, m) => pickTime(m.name, d, m.time, [['Only this day', (t) => edit(d, (r) => { if (m.id) r.manual.find((q) => q.id === m.id).time = t; else r.mealTimes = { ...r.mealTimes, [m.name]: t }; })], ...(m.id ? [] : [['My wake and sleep times', () => go('span')]])]);
function dayRow(d) {
  if (!state.plans[d]?.meals?.length || (set().fasting && state.plans[d].meals_fasting) || !(set().dayTimes.on || DB.day(d).span)) return null; const s = spanOf(d);
  return h('button', { class: 'quietl', onclick: () => sheet(d === today ? 'My day today' : C.fmtDate(d), (close) => { const f = (id, l, v) => h('div', {}, h('label', { for: id }, l), h('input', { id, type: 'time', value: v })); const set2 = (v) => { close(); edit(d, (r) => { if (v) r.span = v; else delete r.span; }); };
    return [h('div', { class: 'two' }, f('sw', 'Wake', s.wake), f('ss', 'Sleep', s.sleep)), h('br'), h('button', { class: 'btn go', onclick: () => { const v = { wake: document.getElementById('sw').value, sleep: document.getElementById('ss').value }; if (C.isTime(v.wake) && C.isTime(v.sleep)) set2(v); } }, 'Move the meals of this day'), DB.day(d).span && h('button', { class: 'btn', onclick: () => set2(null) }, 'Back to my usual times'), h('button', { class: 'btn quiet', onclick: () => { close(); go('span'); } }, 'Every day')]; }) }, `${s.free ? 'No alarm after the night run. S' : `Wake ${C.t12(s.up)}, s`}leep ${s.home ? 'when I am home' : C.t12(s.sleep)}`);
}
function vSpan() {
  const v = { ...set().dayTimes }; const fixed = C.isTime(v.wake); const put = (p) => save(DB.saveSettings({ dayTimes: { ...set().dayTimes, ...p } })); const time = (k, l) => [h('label', { for: k }, l), h('input', { id: k, type: 'time', value: v[k], onchange: (e) => { if (C.isTime(e.target.value)) put({ [k]: e.target.value }); } })]; const ms = mealsOf(today).filter((m) => !m.id);
  const seg = (l, cur, fn) => h('div', { class: 'seg' }, l.map(([k, n]) => h('button', { class: k === cur ? 'on' : '', 'aria-pressed': String(k === cur), onclick: () => fn(k) }, n)));
  return [bar('My day and my meals', 'more'), h('div', { class: 'pad' }, h('label', {}, 'Meal times'), seg([[true, 'From my day'], [false, 'From the plan']], v.on, (on) => put({ on })), v.on && [h('label', {}, 'I wake up'), seg([[false, 'After Fajr'], [true, 'At a fixed time']], fixed, (x) => put({ wake: x ? '06:00' : 'fajr' })), fixed ? time('wake', 'Wake') : [h('label', {}, 'Minutes after Fajr'), h('div', { class: 'ten kinds four' }, [0, 10, 20, 30, 45, 60, 90, 120].map((n) => h('button', { class: v.after === n ? 'on' : '', 'aria-pressed': String(v.after === n), onclick: () => put({ after: n }) }, n)))], time('sleep', 'I sleep at')],
    ms.length > 0 && [h('h2', {}, 'Today'), ms.map((m) => h('div', { class: 'stat' }, h('span', {}, m.name), h('b', {}, m.time ? C.t12(m.time) : ''))), h('p', { class: 'mt' }, 'Medicine times come from your doctor, not from here.')])];
}
const lastShoe = () => { for (const d of Object.keys(state.days).sort().reverse()) { const l = state.days[d].logs.find((q) => q.shoe); if (l && set().shoes.some((s2) => s2.id === l.shoe)) return l.shoe; } return set().shoes.at(-1)?.id; };
function logSheet(d, x, short) {
  const l = { status: short === 'not' ? 'not' : short ? 'short' : 'done', minutes: short ? '' : x.minutes || '', km: (!short && x.km) || '', effort: 0, shoe: set().shoes.at(-1)?.id && lastShoe(), pain: 0, where: '', note: '', fuel: '', gut: 0, ...(x.log || {}) }; const run = ['run', 'walk', 'bike', 'swim'].includes(x.kind);
  sheet(x.title, (close) => {
    const box = h('div'); const num = (k, id, mode) => h('input', { id, type: 'text', inputmode: mode, value: l[k] || '', autocomplete: 'off', oninput: (e) => { l[k] = Number(e.target.value.replace(/[٠-٩]/g, (c) => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[,٫]/g, '.')) || 0; } }); const txt = (k, id) => h('input', { id, type: 'text', maxlength: 300, value: l[k], oninput: (e) => { l[k] = e.target.value; } });
    const ten = (k, from) => h('div', { class: `ten${from ? ' e' : ''}`, role: 'group' }, Array.from({ length: 11 - from }, (_, i) => i + from).map((n) => h('button', { class: l[k] === n ? 'on' : '', 'aria-pressed': String(l[k] === n), onclick: () => { l[k] = n; draw(); } }, n)));
    const draw = () => box.replaceChildren(...[
      h('div', { class: 'seg' }, [['done', 'Done'], ['short', 'Short'], ['not', 'Not done']].map(([k, n]) => h('button', { class: l.status === k ? 'on' : '', 'aria-pressed': String(l.status === k), onclick: () => { l.status = k; draw(); } }, n))),
      l.status !== 'not' && [h('div', { class: run ? 'two' : '' }, h('div', {}, h('label', { for: 'lm' }, 'Minutes'), num('minutes', 'lm', 'numeric')), run && h('div', {}, h('label', { for: 'lk' }, 'Km'), num('km', 'lk', 'decimal'))), h('label', {}, 'How hard? 1 is very easy'), ten('effort', 1)],
      h('label', {}, 'Any pain? 0 is none'), ten('pain', 0),
      l.pain > 0 && [h('label', { for: 'lw' }, 'Where?'), txt('where', 'lw')], l.pain > 3 && h('div', { class: 'note stop' }, h('b', {}, 'Tell your coach today.'), h('p', {}, 'If it stays, see a doctor. This app is not a doctor.')),
      l.status !== 'not' && C.isRun(x) && on('shoes') && set().shoes.length > 1 && [h('label', {}, 'Shoes'), h('div', { class: 'ten kinds' }, set().shoes.map((q) => h('button', { class: l.shoe === q.id ? 'on' : '', onclick: () => { l.shoe = q.id; draw(); } }, q.name)))],
      l.status !== 'not' && on('fuel') && C.isRun(x) && (l.minutes >= 60 || x.minutes >= 60) && [h('label', { for: 'lf' }, 'What did you eat and drink?'), txt('fuel', 'lf'), h('label', {}, 'Your stomach. 5 is perfect'), h('div', { class: 'ten e' }, [1, 2, 3, 4, 5].map((n) => h('button', { class: l.gut === n ? 'on' : '', onclick: () => { l.gut = n; draw(); } }, n)))],
      h('br'), h('br'),
      h('button', { class: 'btn go', onclick: () => {
        if (l.minutes > 1500 || l.km > 400) { toast('That number looks too big. Check it.'); return; }
        const isNew = !x.log; const rec = { status: l.status, minutes: +l.minutes || 0, km: +l.km || 0, effort: l.effort, pain: l.pain, where: l.pain ? l.where.trim() : '', note: l.note.trim(), ...(l.fuel ? { fuel: l.fuel.trim() } : {}), ...(l.gut ? { gut: l.gut } : {}), ...(l.shoe && C.isRun(x) ? { shoe: l.shoe } : {}), ...(l.fb && (l.status === 'not') === (x.log?.status === 'not') ? { fb: l.fb } : {}), title: x.title, kind: x.kind, time: x.time, ...(x.id ? { manualId: x.id } : {}) };
        close(); edit(d, (r) => { const i = x.log ? r.logs.findIndex((q) => q.title === x.log.title && q.time === x.log.time && q.manualId === x.log.manualId) : -1; if (i >= 0) r.logs[i] = rec; else r.logs.push(rec); })
          .then(() => { if (isNew && l.status !== 'not') { celebrate = true; chime([523, 784], set().sound); render(); scrollTo(0, 0); toast(`Training done. +${l.status === 'done' ? 30 : 20} XP`); } else if (l.status === 'not') toast('Saved. Just continue with the next one.'); });
      } }, 'Save'), x.log && h('button', { class: 'txt', onclick: () => { close(); edit(d, (r) => { r.logs = r.logs.filter((q) => !(q.title === x.log.title && q.time === x.log.time && q.manualId === x.log.manualId)); }); } }, 'Delete what I wrote')].flat(3).filter(Boolean));
    draw(); return box;
  });
}

/* ================= CALENDAR ================= */
function vCal(ym) {
  const m = /^\d{4}-(0[1-9]|1[0-2])$/.test(ym || '') ? ym : today.slice(0, 7); const first = `${m}-01`; const prev = C.addDays(first, -1).slice(0, 7); const next = C.addDays(first, 32).slice(0, 7);
  const n = C.diffDays(first, `${next}-01`); const pad = (C.weekday(first) + 1) % 7; const st = set(); const goals = new Set(st.finish_lines.map((f) => f.date).concat(st.race_date || []));
  const swap = (x) => swapTo(`cal/${x}`);
  return [h('header', { class: 'bar' }, h('button', { class: 'ic', 'aria-label': 'Month before', onclick: () => swap(prev) }, icon('back', 'currentColor', 26)), h('h1', { style: null }, C.fmtDate(first, { month: 'long', year: 'numeric' })), m !== today.slice(0, 7) && h('button', { class: 'add', onclick: () => swap(today.slice(0, 7)) }, 'Today'), h('button', { class: 'ic', 'aria-label': 'Next month', onclick: () => swap(next) }, icon('chev', 'currentColor', 26))),
    h('div', { class: 'pad' }, h('div', { class: 'cal' }, ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((w) => h('i', {}, w)), Array.from({ length: pad }, () => h('span')),
      Array.from({ length: n }, (_, i) => { const d = C.addDays(first, i); const k = C.status(state.days[d]); const mark = d > today || (d === today && !C.kept(state.days[d])) || d < st.start ? (goals.has(d) ? 'goal' : C.kept(state.days[d]) ? k : 'none') : C.kept(state.days[d]) ? k : 'empty';
        return h('button', { class: d === today ? 'now' : '', 'aria-label': `${C.fmtDate(d)}${{ full: ', full day', min: ', minimum day', goal: ', finish line' }[mark] || ''}`, onclick: () => go(`day/${d}`) }, i + 1, h('span', { class: 'mks' }, h('span', { class: `mk ${mark === 'goal' ? 'flag' : mark}` }), on('film') && state.films[d] && icon('cam', '#a89f8b', 14))); })),
    h('div', { class: 'key' }, h('span', {}, h('i', { class: 'mk full' }), 'Full'), h('span', {}, h('i', { class: 'mk min' }), 'Minimum'), h('span', {}, h('i', { class: 'mk' }), 'Empty'), h('span', {}, h('i', { class: 'mk flag' }), 'Finish line'), Object.keys(state.films).length > 0 && h('span', {}, icon('cam', '#a89f8b', 16), 'Film')))];
}

/* ================= ONE DAY ================= */
function vDay(d) {
  if (!C.isDate(d)) return vCal();
  const plan = state.plans[d]; const rec = DB.day(d); const { list, orphans } = sessions(d); const meals = mealsOf(d); const past = d <= today; const move = (n) => { peek = false; swapTo(`day/${C.addDays(d, n)}`); scrollTo(0, 0); };
  const goals = set().finish_lines.filter((f) => f.date === d); const mode = rec.mode === 'min' || C.status(rec) === 'min' ? 'tiny' : 'ticks'; const mp = plan?.meal_prep; const ex = extras(d);
  return [bar(C.fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' }), 'cal', h('button', { class: 'ic', 'aria-label': 'Day before', onclick: () => move(-1) }, icon('back', '#a89f8b', 24)), h('button', { class: 'ic', 'aria-label': 'Next day', onclick: () => move(1) }, icon('chev', '#a89f8b', 24))),
    h('div', { class: 'pad' }, h('p', {}, [dayLabel(d), d === today ? 'today' : '', d < today && { full: 'full day', min: 'minimum day' }[C.status(rec)]].filter(Boolean).join(', ')), d === set().race_date ? h('div', { class: 'note' }, h('b', {}, `Race day: ${set().race_name || 'your race'}`)) : goals.map((g) => h('div', { class: 'note' }, h('b', {}, `Finish line: ${g.title}`))),
      plan?.week_note && d === plan.week_start && h('div', { class: 'note' }, h('b', {}, 'This week'), h('p', {}, plan.week_note)), !plan && h('p', {}, d < today ? 'There was no plan for this day.' : 'No plan for this day yet. It comes when you import that week.'),
      X.mission(d), (list.length || orphans.length || mobOf(d)) ? [h('h2', {}, 'Training'), h('div', { class: 'rows' }, mobRow(d), list.map((x) => sessionRow(d, x)), orphans.map((l) => h('div', { class: 'row done' }, h('span', {}, h('b', {}, l.title), h('small', {}, `${DONE[l.status]} (from an older plan)`)))))] : null,
      F.card(d), meals.length ? [h('h2', {}, 'Food'), plan?.food_note && !(set().fasting && plan.meals_fasting) && h('p', {}, plan.food_note), h('div', { class: 'rows' }, meals.map((m) => h('div', { class: 'row' }, h('button', { class: 'tb', 'aria-label': `Change the time: ${m.name}`, onclick: () => mealTime(d, m) }, h('time', {}, m.time ? C.t12(m.time, false) : 'Time')), h('button', { class: 'go nt', onclick: () => go(mealPath(d, m)) }, h('span', {}, h('b', {}, m.name), h('small', {}, m.pack_for_work ? 'Pack it for work' : m.prep_minutes ? `${m.prep_minutes} min` : ''))), mealTick(d, m)))), dayRow(d)] : null,
      mp?.do_today && [h('h2', {}, 'Meal prep today'), mp.makes && h('p', {}, `Makes: ${mp.makes}`), steps(mp.steps), Shop.link(d)],
      d <= today || ex.length ? [h('h2', {}, mode === 'tiny' ? '3 tiny things' : 'My 3 things'), habits(d, mode), editable(d) && !rec.closed && !C.kept(rec) && d !== today && h('button', { class: 'txt', onclick: () => edit(d, (r) => { r.mode = mode === 'tiny' ? 'full' : 'min'; }) }, mode === 'tiny' ? 'It was a full day' : 'It was a minimum day'), ex.length ? [h('h2', {}, 'Also'), ex] : null] : null,
      X.readPages(d), rec.moments.length ? [h('h2', {}, 'Video moments'), rec.moments.map((m) => h('div', { class: 'row' }, h('span', { class: 'go' }, h('time', {}, m.at ? C.t12(m.at, false) : ''), h('span', {}, m.text)), h('button', { class: 'end', 'aria-label': 'Remove', onclick: () => ask('Remove this?', m.text, 'Remove', () => edit(d, (r) => { r.moments = r.moments.filter((q) => q.id !== m.id); })) }, icon('dash', '#a89f8b'))))] : null,
      h('h2', {}, 'Prayers')), prayers(d), h('div', { class: 'pad' }, h('button', { class: 'btn quiet', onclick: () => addSheet(d) }, 'Add something'), h('button', { class: 'btn quiet', onclick: () => go(`change/${d}`) }, 'Change this day'), plan?.private_note && (peek ? h('div', { class: 'note' }, h('b', {}, 'Private note'), h('p', {}, plan.private_note)) : h('button', { class: 'btn quiet', onclick: () => { peek = true; render(); } }, 'Show private note')))];
}

/* ================= THE ROAD ================= */
function vRoad() {
  const st = set(); const j = jn(today); const x = C.totalXP(state.days, st.start); const from = weekStart(today); const w = weekStats(state, from, C.addDays(from, 6)); const nxt = st.finish_lines.find((f) => f.date >= today);
  return [h('header', { class: 'bar' }, h('h1', { class: 'wrap' }, 'The road'), eye()), h('div', { class: 'pad' },
    st.race_date ? [h('div', { class: 'big' }, `KM ${Math.floor(j.km)}`), h('p', {}, `of 100. One day moves you about ${Math.round(100000 / C.diffDays(st.start, st.race_date))} m.`), h('div', { class: 'road' }, road())] : h('p', {}, 'The road appears when your plan sets a race date.'),
    h('h2', {}, `Level ${x.level}`), h('div', { class: 'xp', role: 'img', 'aria-label': `${x.into} of ${C.LEVEL} XP` }, s('svg', { viewBox: `0 0 ${C.LEVEL} 14`, preserveAspectRatio: 'none' }, s('rect', { width: x.into, height: 14, fill: '#C9A957' }))), h('small', {}, `${C.LEVEL - x.into} XP to level ${x.level + 1}. ${x.xp} in total.`),
    X.roadExtra(), st.finish_lines.length ? [h('h2', {}, 'Finish lines'), st.finish_lines.map((f) => { const n = C.diffDays(today, f.date); return h('div', { class: `goal${n < 0 ? ' past' : f === nxt ? ' cur' : ''}` }, h('span', { class: 'fl' }), h('span', { class: 'pv' }, h('b', {}, f.title)), h('small', {}, n < 0 ? C.fmtDate(f.date, { day: 'numeric', month: 'short' }) : n === 0 ? 'Today' : f === nxt ? `in ${n} day${n > 1 ? 's' : ''}` : C.fmtDate(f.date, { day: 'numeric', month: 'short' }))); })] : null,
    h('h2', {}, 'This week'), [['Sessions', `${w.done} of ${w.planned}`], ['Running and walking', `${w.km} km`], ['Training time', `${w.minutes} min`]].map(([a, b]) => h('div', { class: 'stat' }, h('span', {}, a), h('b', { class: 'pv' }, b))))];
}
const weekStart = (d) => state.plans[d]?.week_start || C.addDays(d, -((C.weekday(d) + 2) % 7)); // weeks run Friday to Thursday

/* ================= MORE ================= */
function vMore() {
  const G = [['My plan', [['import', 'Import a plan', 'Training, food or film'], ['shop', 'Shopping list', 'For each week, from my meals'], ['check', 'Check my year', 'What is missing'], ['dates', 'My race date', 'Move the race'], ['times', 'My training times', 'One time for each weekday'], ['span', 'My day and my meals', 'Wake, sleep and meal times'], ['coach', 'Message for my coach', 'The plan format']]],
    ['My film', [['show', 'Show mode', 'For recording your screen'], ['episode', 'Episodes', 'The 7 days of a week together'], ['reports', 'Reports', 'For my editor and my coach'], ['editor', 'Message for my editor', 'The film list format']]],
    ['My app', [['backup', 'Backup', set().lastBackup ? `Last: ${C.fmtDate(set().lastBackup, { day: 'numeric', month: 'long' })}` : 'Not done yet'], ['build', 'Build my app', `${set().features.length} features on`], ['habits', 'My 3 things and my lines', 'Change the words'], ['prayers', 'Prayer times', 'Move them by some minutes'], ['reminders', 'Reminders', "With the iPhone's own app"]]]];
  return [h('header', { class: 'bar' }, h('h1', { class: 'wrap' }, 'More'), eye()), h('div', { class: 'pad' }, G.map(([g, list]) => [h('h2', {}, g), list.map(([k, t, u]) => h('div', { class: 'row' }, h('button', { class: 'go nt', onclick: () => go(k) }, h('span', {}, h('b', {}, t), h('small', {}, u))), h('span', { class: 'end' }, icon('chev', '#a89f8b'))))]),
    h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: set().sound, onchange: (e) => { chime([660, 880], e.target.checked); save(DB.saveSettings({ sound: e.target.checked })); } }), 'Sounds'), h('p', {}, h('small', {}, 'Everything you write stays on this phone.')), h('button', { class: 'txt', onclick: () => ask('Delete everything?', 'This removes your ticks, notes, plan and counters from this phone. Only a backup file can bring them back.', 'Delete everything', () => ask('Are you sure?', 'There is no undo.', 'Yes, delete', async () => { await DB.wipe(); await first(); go(''); render(); toast('Everything is deleted'); }, true), true) }, 'Delete everything'))];
}
const fileInput = (fn) => h('input', { type: 'file', hidden: true, onchange: async (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) { if (f.size > 2e7) toast('This file is too big.'); else fn(await f.text()); } } });

let draft = '';
function vImport() {
  const area = h('textarea', { class: 'code', id: 'pl', placeholder: 'Paste here', spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off', value: draft, oninput: (e) => { draft = e.target.value; } }); const out = h('div', { 'aria-live': 'polite' }); const file = fileInput((t) => { draft = t; area.value = t; check(); });
  function check() {
    const p = parsePlan(draft, set().adjust); area.blur();
    if (p.errors.length) { out.replaceChildren(h('div', { class: 'note stop' }, h('b', {}, 'I did not save this plan.'), h('ul', {}, p.errors.slice(0, 6).map((e) => h('li', {}, e))), p.errors.length > 6 && h('p', {}, `And ${p.errors.length - 6} more.`), h('p', {}, 'Nothing was changed.')), h('button', { class: 'btn quiet', onclick: () => copy(`My app could not read this. Please fix this and send it again:\n- ${p.errors.join('\n- ')}`) }, p.film ? 'Copy this for my editor' : 'Copy this for my coach')); out.scrollIntoView({ behavior: 'smooth' }); return; }
    if (p.film) {
      const fs = Object.keys(p.film).sort(); const n = filmCounts(p.film); const s1 = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`; const dm = (d) => C.fmtDate(d, { day: 'numeric', month: 'long' }); const old = fs.filter((d) => state.films[d]).length;
      out.replaceChildren(h('h2', {}, s1(n.days, 'day')), h('p', { class: 'say' }, fs.length > 1 ? `${dm(fs[0])} to ${dm(fs.at(-1))}` : C.fmtDate(fs[0])), h('p', {}, `${s1(n.shots, 'shot')}, ${s1(n.questions, 'question')}.`), h('p', {}, `${old ? `${s1(old, 'day')} you already have will be replaced. ` : ''}Everything else stays.`), h('br'),
        h('button', { class: 'btn go', onclick: async () => { try { await DB.saveFilm(p.film); draft = ''; go(fs.length === 1 ? `day/${fs[0]}` : 'check'); toast('Film list saved.'); } catch { toast('Could not save. Nothing was changed.'); } } }, 'Save this film list')); out.scrollIntoView({ behavior: 'smooth' }); return;
    }
    const box = h('input', { type: 'checkbox', checked: !set().configured }); const ds = Object.values(p.days).sort((a, b) => (a.date < b.date ? -1 : 1));
    out.replaceChildren(...[p.warnings.length && h('div', { class: 'note stop' }, h('b', {}, 'Please look at this'), h('ul', {}, p.warnings.map((w) => h('li', {}, w)))), ds.length > 0 && h('h2', {}, p.whole ? `Your whole plan: ${ds.length} days` : ds.length === 7 ? 'Your week' : 'What changes'), p.whole && h('p', {}, `From ${C.fmtDate(ds[0].date)} to ${C.fmtDate(ds.at(-1).date)}. Here is the first week:`),
      ds.slice(0, 7).map((d) => h('div', { class: 'row' }, h('span', { class: 'go' }, h('time', {}, C.fmtDate(d.date, { weekday: 'short', day: 'numeric' })), h('span', {}, h('b', {}, d.has && !d.has.includes('training') ? d.meals.map((m) => m.name).join(', ') || 'Small change' : d.training.map((t) => t.title).join(' + ') || 'No training'), h('small', {}, `${d.meals.length} meals${d.meal_prep.do_today ? ', meal prep' : ''}`))))),
      p.setup && h('label', { class: 'check' }, box, 'Also set my 3 things, tiny things, lines and dates from this file'), h('br'), h('button', { class: 'btn go', onclick: async () => { try { await DB.savePlan(p, p.setup && box.checked); draft = ''; go(''); render(); toast('Saved. Your ticks are untouched.'); } catch { toast('Could not save. Your old plan is still here.'); } } }, 'Save this plan')].flat().filter(Boolean)); out.scrollIntoView({ behavior: 'smooth' });
  }
  return [bar('Import a plan', 'more'), h('div', { class: 'pad' }, h('p', {}, 'Paste it, or choose the file.'), area, h('br'), h('br'), h('button', { class: 'btn go', onclick: check }, 'Check it'), h('button', { class: 'btn', onclick: () => file.click() }, 'Choose a file'), file, h('br'), out)];
}

let rep = { who: 'editor', back: 0 };
function vReports(who) {
  if (who) { rep.who = who; history.replaceState(history.state, '', '#reports'); }
  const seg = (k, l) => h('div', { class: 'seg' }, l.map(([v, n]) => h('button', { class: rep[k] === v ? 'on' : '', 'aria-pressed': String(rep[k] === v), onclick: () => { rep = { ...rep, [k]: v }; render(); } }, n))); const top = [seg('who', [['editor', 'For my editor'], ['coach', 'For my coach']]), h('br')];
  if (rep.who === 'editor') return [bar('Reports', 'more'), h('div', { class: 'pad' }, top, F.report())];
  const from = C.addDays(weekStart(today), -7 * rep.back); const to = C.addDays(from, 6); const text = coachReport(state, from, to);
  return [bar('Reports', 'more'), h('div', { class: 'pad' }, top, seg('back', [[0, 'This week'], [1, 'Last week']]), h('pre', {}, text), h('button', { class: 'btn go', onclick: () => copy(text) }, 'Copy'), navigator.share && h('button', { class: 'btn', onclick: () => share(text) }, 'Send'))];
}

function vBackup() {
  const file = fileInput((t) => { let b; try { b = DB.readBackup(t); } catch (e) { toast(e.message); return; } const n = Object.keys(b.days).length;
    ask('Bring this backup back?', `It is from ${C.fmtDate(String(b.made).slice(0, 10))} and has ${n} day${n === 1 ? '' : 's'}. It replaces what is on this phone now.`, 'Bring it back', async () => { try { await DB.restore(b); go(''); render(); toast('Everything is back'); } catch { toast('It did not work. Nothing was changed.'); } }); });
  return [bar('Backup', 'more'), h('div', { class: 'pad' }, h('p', {}, 'Save a file once a week. The iPhone can delete web app data.'), h('p', {}, 'Choose "Save to Files". It has your private notes in it.'), h('br'),
    h('button', { class: 'btn go', onclick: async () => { if (await saveFile(`my-day-${today}.json`, DB.backup())) { await save(DB.saveSettings({ lastBackup: today })); toast('Check that the file is in Files'); } } }, 'Save a backup'), h('button', { class: 'btn', onclick: () => file.click() }, 'Bring a backup back'), file, h('p', {}, h('small', {}, set().lastBackup ? `Last backup: ${C.fmtDate(set().lastBackup)}` : 'No backup yet')))];
}

function vHabits() {
  const st = structuredClone(set()); const f = (o, k, l, max) => { const id = `f${Math.random().toString(36).slice(2)}`; return [h('label', { for: id }, l), h('input', { id, type: 'text', maxlength: max, value: o[k], oninput: (e) => { o[k] = e.target.value; } })]; };
  const date = (k, l) => [h('label', { for: k }, l), h('input', { id: k, type: 'date', value: st[k] || '', oninput: (e) => { st[k] = e.target.value || null; } })]; const lines = h('textarea', { id: 'ls', value: st.lines.join('\n') });
  return [bar('My 3 things', 'more'), h('div', { class: 'pad' }, h('p', {}, 'Days you already ticked keep their old words.'), st.three.map((x, i) => [h('h2', {}, `Thing ${i + 1}`), f(x, 'text', 'Full day', 60), f(x, 'when', 'When', 40), f(st.tiny[i], 'text', 'Tiny version, for a minimum day', 60)]), h('h2', {}, 'My own lines'), h('label', { for: 'ls' }, 'One on each row. Today shows one each day.'), lines, h('h2', {}, 'Dates'), date('start', 'Day 1'), date('race_date', 'Race day'), f(st, 'race_name', 'Race name', 40), h('br'), h('br'),
    h('button', { class: 'btn go', onclick: () => { st.three.concat(st.tiny).forEach((x) => { x.text = x.text.trim(); }); if (st.three.concat(st.tiny).some((x) => !x.text)) { toast('One thing is empty.'); return; } if (!st.start || (st.race_date && st.race_date <= st.start)) { toast('Race day must be after day 1.'); return; } st.lines = lines.value.split('\n').map((x) => x.trim()).filter(Boolean); save(DB.saveSettings({ ...st, configured: true })).then(() => { go('more'); toast('Saved'); }); } }, 'Save'))];
}

function vPrayers() {
  const t = C.prayerTimes(today, set().adjust);
  return [bar('Prayer times', 'more'), h('div', { class: 'pad' }, h('p', {}, 'Cairo. Move each one to match your mosque.'), t.map((p) => { const n = set().adjust[p.key] || 0; const mv = (x) => () => { const v = Math.max(-30, Math.min(30, n + x)); save(DB.saveSettings({ adjust: { ...set().adjust, [p.key]: v } })); };
    return h('div', { class: 'stepper' }, h('span', {}, h('b', {}, p.name), h('br'), h('small', {}, C.t12(C.clock(p.at)))), h('button', { 'aria-label': `${p.name} one minute earlier`, onclick: mv(-1) }, '−'), h('span', {}, n > 0 ? `+${n}` : n), h('button', { 'aria-label': `${p.name} one minute later`, onclick: mv(1) }, '+')); }), h('p', {}, h('small', {}, 'For a question about prayer itself, ask a scholar.')))];
}
function vReminders() {
  return [bar('Reminders', 'more'), h('div', { class: 'pad' }, h('p', {}, 'This app cannot wake your phone while it is closed. The Reminders app on your iPhone can.'), h('p', {}, 'Make 3 there, no more:'), ['Time for my day', 'Time for my next step', 'Time to close my day'].map((t) => h('div', { class: 'row' }, h('span', { class: 'go nt' }, h('b', {}, t)), h('button', { class: 'add', onclick: () => copy(t) }, 'Copy'))), h('h2', {}, 'How'), steps(['Open Reminders and tap New Reminder.', 'Paste the text.', 'Tap the i button, then turn on Date and Time.', 'Set Repeat to Daily.']), '')];
}
const vCoach = () => [bar('Message for my coach', 'more'), h('div', { class: 'pad' }, h('button', { class: 'btn go', onclick: () => copy(COACH_MESSAGE) }, 'Copy the message'), h('pre', {}, COACH_MESSAGE))];

/* ================= start ================= */
async function first() {
  const d = living(now());
  if (!set().firstUse) await DB.saveSettings({ firstUse: d, start: set().start || d });
}
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
function install() { // on iPhone the installed app has its own storage, so install comes before everything
  sheet('Put me on your home screen first', (close) => [steps(['Tap the Share button in Safari.', 'Tap "Add to Home Screen".', 'Open My Day from your home screen.']), h('p', {}, 'Do this before you import anything. What you write here in Safari does not move to the installed app.'), h('br'), h('button', { class: 'btn quiet', onclick: close }, 'Only look around')]);
}
(async () => {
  try { await DB.open(); await first(); } catch { app.replaceChildren(h('div', { class: 'cover' }, h('p', {}, 'This browser does not let the app save. Open it in a normal window, not a private one.'))); return; }
  render();
  if (/iPhone|iPad/.test(navigator.userAgent) && !standalone()) install();
  navigator.storage?.persist?.().catch(() => {});
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  let sig = ''; const tick = () => { const n = now(); const x = `${living(n)}${C.prayerTimes(living(n), set().adjust).filter((p) => p.at > n).length}`; if (x !== sig) { const was = sig; sig = x; if (was && !(Show.active() && was.slice(0, 10) === x.slice(0, 10)) && !document.querySelector('dialog') && !/^#(import|change|dates|reports|show|habits|page|review|times|videos|deadlines|focus|quran|shoes|kit|session)/.test(location.hash)) render(); } };
  tick(); setInterval(tick, 20000); document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(); X.focusDone(); } });
  setInterval(() => { if (!Show.active()) X.focusDone(); }, 5000); X.focusDone();
})();
