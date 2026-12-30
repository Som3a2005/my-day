import { addDays, counters, diffDays, fmtDate, isRest, isRun, kept, load, matchLogs, status } from './core.js';

const short = (d) => fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' });
export const sessionsOf = (plan, rec) => {
  const manual = (rec?.manual || []).filter((m) => m.type === 'training').map((m) => ({ ...m, title: m.text }));
  const list = [...(plan?.training || []), ...manual];
  const { matched, orphans } = matchLogs(list, rec?.logs || []);
  return { list: list.map((s, i) => ({ ...s, time: (!s.id && rec?.times?.[s.title]) || s.time, log: matched[i] })), orphans };
};
export function weekStats(state, from, to) {
  let planned = 0, doneN = 0, km = 0, longest = 0, total = 0, minutes = 0, pain = null; const rows = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const { list, orphans } = sessionsOf(state.plans[d], state.days[d]);
    for (const s of [...list, ...orphans.map((l) => ({ ...l, id: 'x', log: l }))]) {
      if (isRest(s)) continue;
      if (!s.id) planned++;
      const l = s.log; const did = l && l.status !== 'not';
      if (did && !s.id) doneN++;
      if (did) {
        minutes += l.minutes || 0; total += load(l);
        if (isRun(l)) { km += l.km || 0; longest = Math.max(longest, l.km || 0); }
      }
      if (l && l.pain > 0 && (!pain || l.pain > pain.n)) pain = { n: l.pain, where: l.where };
      rows.push({ d, title: s.title, extra: !!s.id, l });
    }
  }
  return { planned, done: doneN, km: Math.round(km * 10) / 10, longest, load: total, minutes, pain, rows };
}
export function coachReport(state, from, to) {
  const w = weekStats(state, from, to);
  const out = [`WEEK REPORT ${short(from)} to ${short(to)}`, '',
    `Sessions done: ${w.done} of ${w.planned} planned`, `Running and walking: ${w.km} km`, `Longest: ${w.longest} km`,
    `Training time: ${w.minutes} min`, `Load (minutes x effort): ${w.load}`,
    `Highest pain: ${w.pain ? `${w.pain.n}/10${w.pain.where ? `, ${w.pain.where}` : ''}` : 'none written'}`, ''];
  for (const r of w.rows) {
    const l = r.l; const bits = [];
    if (l && l.status !== 'not') {
      if (l.minutes) bits.push(`${l.minutes} min`); if (l.km) bits.push(`${l.km} km`); if (l.effort) bits.push(`effort ${l.effort}/10`);
    }
    if (l?.pain > 0) bits.push(`pain ${l.pain}/10${l.where ? ` ${l.where}` : ''}`);
    if (l?.fuel) bits.push(`ate: ${l.fuel}`); if (l?.gut) bits.push(`stomach ${l.gut}/5`);
    if (l) bits.push(...feedback(l));
    if (l?.note) bits.push(`"${l.note}"`);
    const word = !l ? 'nothing written' : { done: 'done', short: 'short version', not: 'not done' }[l.status];
    out.push(`${short(r.d)}: ${r.title}${r.extra ? ' (extra)' : ''}: ${word}${bits.length ? `, ${bits.join(', ')}` : ''}`);
  }
  const sum = feedbackSum(w.rows.map((r) => r.l).filter(Boolean)); if (sum.length) out.push('', ...sum);
  const D = []; for (let d = from; d <= to; d = addDays(d, 1)) if (state.days[d]) D.push(state.days[d]);
  const avg = (f) => { const v = D.map(f).filter((x) => x > 0); return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : null; };
  const sl = avg((r) => sleepHours(r)); const en = avg((r) => r.body?.energy); const mo = avg((r) => r.body?.mood); const kg = D.map((r) => r.body?.weight).filter(Boolean).pop();
  const more = [sl && `Sleep: ${sl} h on average`, en && `Energy: ${en}/5`, mo && `Mood: ${mo}/5`, kg && `Weight: ${kg} kg`].filter(Boolean);
  const rv = state.settings.reviews?.[from];
  if (more.length) out.push('', ...more);
  if (rv) out.push('', ...[['Went well', rv.well], ['Got in the way', rv.block], ['One change', rv.change], ['Stomach and food', rv.food], ['Next week', rv.next], ['Note', rv.note]].filter((x) => x[1]).map((x) => `${x[0]}: ${x[1]}`));
  return out.join('\n');
}
export const sleepHours = (r) => { if (!r?.sleep?.bed || !r?.sleep?.wake) return 0; const m = (t) => { const [a, b] = t.split(':').map(Number); return a * 60 + b; }; const x = (m(r.sleep.wake) - m(r.sleep.bed) + 1440) % 1440; return x > 0 && x < 960 ? x / 60 : 0; };
/* ---------- the short feedback after a session ---------- */
export const BODY = ['Heavy', 'Normal', 'Fresh']; export const LEFT = ['Nothing', 'A little', 'A lot'];
const HARD = { run: ['Breathing', 'Legs', 'Feet', 'Stomach', 'Heat', 'Head'], strength: ['Legs', 'Core', 'Arms', 'Balance', 'Technique', 'Head'], swim: ['Breathing', 'Arms', 'Legs', 'Technique', 'Head'], bike: ['Legs', 'Breathing', 'Seat', 'Heat', 'Head'], sport: ['Breathing', 'Legs', 'Feet', 'Heat', 'Head'] };
export const hardOf = (kind) => HARD[kind === 'walk' ? 'run' : kind] || ['Breathing', 'Legs', 'Arms', 'Technique', 'Head'];
export const BLOCK = ['No time', 'Tired', 'Sick', 'Pain', 'Weather', 'No energy', 'Plans changed'];
export const feedback = (l) => { const f = l.fb || {}; return l.status === 'not' ? [f.why?.length && `why: ${f.why.join(', ').toLowerCase()}`].filter(Boolean) : [f.body && `body ${f.body.toLowerCase()}`, f.left && `energy left: ${f.left.toLowerCase()}`, f.hard?.length && `hard: ${f.hard.join(', ').toLowerCase()}`].filter(Boolean); };
export function feedbackSum(logs) {
  const c = (l) => { const m = {}; for (const x of l) m[x] = (m[x] || 0) + 1; return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k.toLowerCase()} ${n}`).join(', '); }; const did = logs.filter((l) => l.status !== 'not');
  return [['Body', c(did.map((l) => l.fb?.body).filter(Boolean))], ['Energy left', c(did.map((l) => l.fb?.left).filter(Boolean))], ['Hard most often', c(did.flatMap((l) => l.fb?.hard || []))], ['Why not done', c(logs.filter((l) => l.status === 'not').flatMap((l) => l.fb?.why || []))]].filter((x) => x[1]).map((x) => `${x[0]}: ${x[1]}`);
}
