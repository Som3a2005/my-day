// The catalogue of switches, and everything that is worked out from my days: badges, rings, load, traffic light.
import * as C from './core.js';
import { sessionsOf, sleepHours, weekStats } from './reports.js';

// Order = the order in which the app suggests them.
export const FEATURES = [
  ['missions', 'Daily mission', 'One surprise each day that is not training', 'Game'],
  ['film', 'Film today', 'What your editor decided for today', 'Life'],
  ['morning', 'Morning page', 'Intention, top 3, one thanks. 1 minute', 'Mind'],
  ['evening', 'Evening page', 'What went well, and tomorrow\'s first step', 'Mind'],
  ['videos', 'Video line', 'Idea, script, filmed, edited, posted', 'Life'],
  ['repair', 'Streak repair', '7 kept days earn 1 repair. It saves a missed day by itself', 'Game'],
  ['sleep', 'Sleep', 'One tap when you wake, one tap at bedtime', 'Body'],
  ['brain', 'Training brain', 'Load, longest run, and the light for a bigger week', 'Body'],
  ['boss', 'Weekly boss', 'Every session hits the boss of the week', 'Game'],
  ['ramadan', 'Ramadan mode', 'Iftar, suhoor, training after iftar. You start it by hand', 'Faith'],
  ['quran', 'Quran pages', 'A small daily goal, or a full khatma plan', 'Faith'],
  ['review', 'Weekly review', '5 minutes. It goes into your coach report', 'Mind'],
  ['badges', 'Badges', '20 to find', 'Game'],
  ['water', 'Water', 'One big button for each glass', 'Body'],
  ['body', 'Energy and mood', '1 to 5. Weight once a week. Stays on this phone', 'Body'],
  ['rings', 'Rings and day score', 'Move, eat, grow', 'Game'],
  ['junk', 'No junk food counter', 'Counts the days. A slip never deletes your best', 'Body'],
  ['focus', 'Focus timer', '25 or 50 minutes', 'Life'],
  ['deadlines', 'Uni deadlines', 'Name, date, days left', 'Life'],
  ['adhkar', 'Adhkar', 'Two quiet ticks, morning and evening', 'Faith'],
  ['fuel', 'Food on long runs', 'What you ate and how your stomach was', 'Body'],
  ['shoes', 'Shoes', 'Km on each pair', 'Body'],
  ['kit', 'Race kit', 'A list to tick before the big day', 'Body'],
  ['makeup', 'Fasts to make up', 'A quiet number', 'Faith'],
];

export function rings(state, d) {
  const r = state.days[d]; const { list } = sessionsOf(state.plans[d], r); const tr = list.filter((s) => !C.isRest(s)); const plan = state.plans[d];
  const meals = (state.settings.fasting && plan?.meals_fasting) || plan?.meals || []; const g = r ? Math.max(r.ticks.filter(Boolean).length, r.tiny.filter(Boolean).length) / 3 : 0;
  const move = tr.length ? tr.filter((s) => s.log && s.log.status !== 'not').length / tr.length : 1; // a rest day is done
  const eat = meals.length ? Math.min(1, (r?.meals.length || 0) / Math.min(3, meals.length)) : 0;
  return { move, eat, grow: g, score: Math.round((move + eat + g) / 3 * 100) };
}

export function badges(state, today) {
  const st = state.settings; const ds = Object.entries(state.days).filter(([d]) => d >= st.start && d <= today); const c = C.counters(state.days, today, st.start);
  let best = 0; let run = 0; for (let d = st.start; d <= today; d = C.addDays(d, 1)) { if (C.kept(state.days[d])) { run++; best = Math.max(best, run); } else run = 0; }
  const logs = ds.flatMap(([, r]) => r.logs.filter((l) => l.status !== 'not')); const far = Math.max(0, ...logs.filter(C.isRun).map((l) => l.km || 0)); const ms = ds.filter(([, r]) => r.mission?.done).length; const posted = st.videos.filter((v) => v.stage === 4).length;
  const back = ds.some(([d]) => C.isComeback(state.days, d, st.start));
  const n = (name, have, need, text) => ({ name, text, have: Math.min(have, need), need, on: have >= need });
  return [n('First step', c.total, 1, 'Your first day'), n('One week', best, 7, '7 days in a row'), n('30 in 30', best, 30, '30 days in a row'), n('75', best, 75, '75 days in a row'), n('Hundred chain', best, 100, '100 days in a row'),
    n('50 days', c.total, 50, '50 days in total'), n('150 days', c.total, 150, '150 days in total'), n('250 days', c.total, 250, '250 days in total'), n('Comeback', back ? 1 : 0, 1, 'You came back after a miss'),
    n('10 sessions', logs.length, 10, 'Training done 10 times'), n('100 sessions', logs.length, 100, 'Training done 100 times'), n('5 km', far, 5, 'One run'), n('10 km', far, 10, 'One run'), n('Half', far, 21, '21 km in one run'), n('Marathon', far, 42, '42 km in one run'), n('Fifty', far, 50, '50 km in one run'), n('THE 100', far, 100, '100 km'),
    n('10 missions', ms, 10, 'Missions done'), n('100 missions', ms, 100, 'Missions done'), n('10 videos', posted, 10, 'Videos posted')];
}

export const weekOf = (state, d) => state.settings.weeks.find((w) => d >= w.start && d < C.addDays(w.start, 7));
export function boss(state, d) {
  const w = weekOf(state, d); if (!w?.boss) return null; const s = weekStats(state, w.start, C.addDays(w.start, 6));
  const need = Math.max(1, Math.ceil(s.planned * 0.8)); return { ...w, done: s.done, need, left: Math.max(0, need - s.done), beaten: s.planned > 0 && s.done >= need };
}

/* The training brain: clear rules, nothing leaves the phone. It shows, it never changes the plan. */
export function brain(state, today, weekStart) {
  const st = state.settings; const cur = weekStart(today); const W = [4, 3, 2, 1, 0].map((n) => { const from = C.addDays(cur, -7 * n); return { from, ...weekStats(state, from, C.addDays(from, 6)) }; });
  const past = W.slice(0, 4).filter((w) => w.from >= st.start); const avg = past.length ? past.reduce((a, w) => a + w.load, 0) / past.length : 0; const now = W[4];
  const longest = (a, b) => { let m = 0; for (let d = a; d <= b; d = C.addDays(d, 1)) for (const l of state.days[d]?.logs || []) if (l.status !== 'not' && C.isRun(l)) m = Math.max(m, l.km || 0); return m; };
  const recent = longest(C.addDays(today, -30), today); let next = null;
  for (let i = 0; i < 8 && !next; i++) { const d = C.addDays(today, i); const { list } = sessionsOf(state.plans[d], state.days[d]); const s = list.find((x) => !x.log && x.km && x.km > Math.max(recent * 1.1, 5)); if (s && recent) next = { d, km: s.km, title: s.title }; }
  // the conditions for a higher peak
  const used = C.diffDays(st.start, today) + 1; const from8 = C.addDays(today, -55); let bad = 0; let logged = 0;
  for (let d = from8 < st.start ? st.start : from8; d <= today; d = C.addDays(d, 1)) for (const l of state.days[d]?.logs || []) { logged++; if (l.pain > 3) bad++; }
  const eight = weekStats(state, from8 < st.start ? st.start : from8, C.addDays(today, -1)); const pct = eight.planned ? Math.round(eight.done / eight.planned * 100) : 0;
  const sl = []; for (let i = 0; i < 28; i++) { const h = sleepHours(state.days[C.addDays(today, -i)]); if (h) sl.push(h); } const sa = sl.length ? sl.reduce((a, b) => a + b, 0) / sl.length : 0;
  const kg = Object.entries(state.days).filter(([d, r]) => d <= today && r.body?.weight).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([, r]) => r.body.weight);
  const G = (up) => st.gates.filter((g) => g.up === up); const gate = (g) => [g.title, st.passed[g.date] === true ? 'yes' : st.passed[g.date] === false ? 'no' : 'wait', st.passed[g.date] === undefined ? C.fmtDate(g.date, { day: 'numeric', month: 'short' }) : st.passed[g.date] ? 'Passed' : 'Not passed'];
  const enough = used >= 56 && logged >= 20;
  const base = [...G(1).map(gate), ['No pain over 3 for 8 weeks', !enough ? (bad ? 'no' : 'wait') : bad ? 'no' : 'yes', bad ? `${bad} time${bad > 1 ? 's' : ''} in the last 8 weeks` : enough ? 'Clear' : `Week ${Math.min(8, Math.ceil(used / 7))} of 8`],
    ['85% of sessions done', !enough ? 'wait' : pct >= 85 ? 'yes' : 'no', eight.planned ? `${pct}% so far` : 'No data yet'], ['Sleep is holding, 7 hours or more', sl.length < 14 ? 'wait' : sa >= 7 ? 'yes' : 'no', sl.length ? `${sa.toFixed(1)} h, from ${sl.length} nights` : 'Turn on Sleep']];
  const top = [...G(2).map(gate), ['Weight is going down slowly', kg.length < 4 ? 'wait' : kg.at(-1) < kg[0] ? 'yes' : 'no', kg.length < 4 ? 'Needs 4 weekly weights' : `${(kg.at(-1) - kg[0]).toFixed(1)} kg`]];
  const light = (l) => (l.some((x) => x[1] === 'no') ? 'stay' : l.every((x) => x[1] === 'yes') ? 'go' : 'wait');
  return { W, avg, now, jump: past.length >= 2 && avg > 0 && now.load > avg * 1.3 ? Math.round((now.load / avg - 1) * 100) : 0, recent, next, base, top, lightA: light(base), lightB: light([...base, ...top]), bad };
}
