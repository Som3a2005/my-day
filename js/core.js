// Pure rules: dates, prayers, chain, XP. No screen and no storage in here.
import { CalculationMethod, Coordinates, PrayerTimes } from '../vendor/adhan.esm.min.js';

export const TZ = 'Africa/Cairo';
export const PRAYERS = [
  ['fajr', 'Fajr', 'الفجر'], ['dhuhr', 'Dhuhr', 'الظهر'], ['asr', 'Asr', 'العصر'],
  ['maghrib', 'Maghrib', 'المغرب'], ['isha', 'Isha', 'العشاء'],
];

/* ---------- dates: always 'YYYY-MM-DD' strings ---------- */
const toUTC = (d) => { const [y, m, n] = d.split('-').map(Number); return Date.UTC(y, m - 1, n); };
export const addDays = (d, n) => new Date(toUTC(d) + n * 864e5).toISOString().slice(0, 10);
export const diffDays = (a, b) => Math.round((toUTC(b) - toUTC(a)) / 864e5);
export const weekday = (d) => new Date(toUTC(d)).getUTCDay(); // 0 = Sunday
export const isDate = (d) => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d)
  && !Number.isNaN(toUTC(d)) && new Date(toUTC(d)).toISOString().slice(0, 10) === d;
export const isTime = (t) => typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
export const fmtDate = (d, o = { weekday: 'long', day: 'numeric', month: 'long' }) =>
  new Intl.DateTimeFormat('en-GB', { ...o, timeZone: 'UTC' }).format(toUTC(d)).replace(',', '');
const hm = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: TZ });
export const clock = (date) => hm.format(date); // 'HH:MM' in Cairo
export const cairoDate = (date) => new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: TZ }).format(date);
export const mins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
// A 00:30 item belongs to the end of the day being lived, so it sorts last.
export const dayMins = (t) => mins(t) + (mins(t) < 240 ? 1440 : 0);
export const t12 = (t, ap = true) => {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')}${ap ? (h < 12 ? ' am' : ' pm') : ''}`;
};

/* ---------- prayers ---------- */
const cairo = new Coordinates(30.0444, 31.2357);
export function prayerTimes(d, adjust = {}) {
  const [y, m, n] = d.split('-').map(Number);
  const p = new PrayerTimes(cairo, new Date(y, m - 1, n), CalculationMethod.Egyptian());
  return PRAYERS.map(([key, name, ar]) => ({
    key,
    name: key === 'dhuhr' && weekday(d) === 5 ? 'Jumu\'ah' : name,
    ar: key === 'dhuhr' && weekday(d) === 5 ? 'الجمعة' : ar,
    at: new Date(p[key].getTime() + (adjust[key] || 0) * 60000),
  }));
}
const prayerAt = (d, key, adjust) => prayerTimes(d, adjust).find((p) => p.key === key).at;

// The coach can write a moment instead of a clock time. It follows the prayer times of that day.
export const TOKENS = { iftar: ['maghrib', 0], before_iftar: ['maghrib', -45], after_iftar: ['maghrib', 105], after_taraweeh: ['isha', 100] };
export const isWhen = (t) => t === '' || isTime(t) || t === 'suhoor' || t in TOKENS;
export function resolveTime(d, t, adjust) {
  if (!t || isTime(t)) return { time: t || '', late: false };
  if (t === 'suhoor') return { time: clock(new Date(prayerAt(addDays(d, 1), 'fajr', adjust) - 45 * 60000)), late: true }; // eaten at the end of this day, before the next Fajr
  const [k, m] = TOKENS[t]; return { time: clock(new Date(+prayerAt(d, k, adjust) + m * 60000)), late: false };
}
export const order = (x) => (x.early ? mins(x.time) : x.time ? dayMins(x.time) + (x.late ? 1440 : 0) : 1);

export const hhmm = (m) => { const x = ((Math.round(m) % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
// Food that belongs to a run: the bite before it, the food during it, the meal after it. It moves with the run and nothing else moves it.
export const runFood = (n) => /^(pre-r(un|ace)\b(?! dinner)|during the r|recovery breakfast|after the (run|finish|race))/i.test(n);
export function withRun(meals, from, to) {
  // from: when the plan starts the run. to: when I start it. Returns a time and a place in the day for each meal of the run.
  const day = mins(from) < 720; return meals.map((m) => { if (!runFood(m.name) || !isTime(m.time)) return null; const t = mins(m.time); const before = /^pre/i.test(m.name); const gap = before ? ((mins(from) - t) + 1440) % 1440 : -(((t - mins(from)) + 1440) % 1440); const at = mins(to) - gap; return { time: hhmm(at), early: day && at < 240, late: at >= 1440 }; });
}
// Meals follow my real day: the first 30 minutes after I wake, the last 2 hours before I sleep, the others keep their distance in between.
export function spreadMeals(times, wake, sleep) {
  const ok = times.filter(isTime).map(dayMins); if (ok.length < 2) return times; const a = Math.min(...ok); const b = Math.max(...ok); const first = mins(wake) + 30; let last = mins(sleep) - 120; if (last < first) last += 1440;
  if (a >= first - 10 && a - first <= 240 && Math.abs(b - last) <= 10) return times; // the plan already fits my day
  if (a === b || last - first < 240 || last - first > 1260) return times; return times.map((t) => (isTime(t) ? hhmm(Math.round((first + ((dayMins(t) - a) / (b - a)) * (last - first)) / 5) * 5) : t));
}

/* ---------- which day am I living? ---------- */
export function livingDay(now, days = {}, adjust = {}) {
  const cal = cairoDate(now);
  if (now >= prayerAt(cal, 'fajr', adjust)) return cal;
  const prev = addDays(cal, -1);
  return days[prev]?.closed ? cal : prev; // closed after midnight: the new day can open
}
// Yesterday can be filled in until Maghrib of today.
export const yesterdayOpen = (now, today, adjust = {}) => now < prayerAt(today, 'maghrib', adjust);

/* ---------- full, minimum, empty ---------- */
export const newDay = () => ({ mode: 'full', ticks: [false, false, false], tiny: [false, false, false], pages: {}, prayers: {}, logs: [], meals: [], extras: [], manual: [], moments: [], times: {}, closed: false });
export const all = (a) => Array.isArray(a) && a.length > 0 && a.every(Boolean);
export function status(rec) {
  if (!rec) return 'empty';
  if (all(rec.ticks)) return 'full';
  if (all(rec.tiny)) return 'min';
  return rec.ticks?.some(Boolean) || rec.tiny?.some(Boolean) ? 'some' : 'empty';
}
export const kept = (rec) => ['full', 'min'].includes(status(rec));

// With streak repair on: every 7 kept days earn one repair (2 at most). A missed day uses it by itself.
function repaired(days, today, start) {
  let run = 0; let bank = 0; let used = null;
  for (let d = start; d <= today; d = addDays(d, 1)) {
    if (kept(days[d])) { run++; if (run % 7 === 0) bank = Math.min(2, bank + 1); } else if (d !== today) {
      if (run && bank) { bank--; used = d; } else { run = 0; }
    }
  }
  return { run, bank, used };
}
export function counters(days, today, start, repair) {
  const keptDays = Object.keys(days).filter((d) => d >= start && d <= today && kept(days[d])).sort();
  const run = (from) => { let n = 0; for (let d = from; d >= start && kept(days[d]); d = addDays(d, -1)) n++; return n; };
  const y = addDays(today, -1);
  const chain = kept(days[today]) ? run(today) : run(y);
  const last = keptDays.filter((d) => d < today).pop() || null;
  const missedYesterday = y >= start && !kept(days[y]);
  const r = repair ? repaired(days, today, start) : null;
  return {
    chain: r ? r.run : chain, bank: r?.bank || 0, repaired: r?.used === y, total: keptDays.length, last, missedYesterday,
    // the chain I would have if yesterday is filled in
    rescue: missedYesterday ? 1 + run(addDays(y, -1)) + (kept(days[today]) ? 1 : 0) : 0,
  };
}

/* ---------- XP: always worked out from the days, never stored. Prayers are not in it. ---------- */
export const LEVEL = 250;
export function dayXP(rec, comeback) {
  if (!rec) return 0;
  let xp = rec.ticks.filter(Boolean).length * 10 + rec.tiny.filter(Boolean).length * 10;
  xp = Math.min(xp, 30);
  if (kept(rec)) xp += 20 + (comeback ? 25 : 0);
  for (const l of rec.logs) xp += l.status === 'done' ? 30 : l.status === 'short' ? 20 : 0;
  xp += rec.meals.length * 5;
  xp += Math.min(5, rec.extras.length + rec.manual.filter((m) => m.type === 'task' && m.done).length) * 5;
  if (rec.mission?.done) xp += 15;
  xp += ['m', 'e'].filter((k) => rec.pages?.[k]?.at).length * 10;
  xp += Math.min(4, Math.floor((rec.focus || 0) / 25)) * 10;
  return xp;
}
export function isComeback(days, d, start) {
  return kept(days[d]) && addDays(d, -1) >= start && !kept(days[addDays(d, -1)])
    && Object.keys(days).some((x) => x >= start && x < d && kept(days[x]));
}
export function totalXP(days, start) {
  let xp = 0;
  for (const d of Object.keys(days)) if (d >= start) xp += dayXP(days[d], isComeback(days, d, start));
  return { xp, level: Math.floor(xp / LEVEL) + 1, into: xp % LEVEL };
}

/* ---------- matching what I logged to the plan, even after the coach changes it ---------- */
export function matchLogs(sessions, logs) {
  const left = [...logs]; const out = sessions.map(() => null);
  const pass = (ok) => sessions.forEach((s, i) => {
    if (out[i]) return;
    const j = left.findIndex((l) => ok(s, l));
    if (j >= 0) out[i] = left.splice(j, 1)[0];
  });
  pass((s, l) => s.id && l.manualId === s.id);
  pass((s, l) => !s.id && !l.manualId && l.title === s.title && l.time === s.time);
  pass((s, l) => !s.id && !l.manualId && l.title === s.title);
  pass((s, l) => !s.id && !l.manualId && l.kind && l.kind === s.kind);
  return { matched: out, orphans: left };
}
export const load = (l) => (l.status !== 'not' && l.minutes && l.effort ? l.minutes * l.effort : 0);
export const isRest = (s) => s.kind === 'rest' || s.kind === 'mobility';
const RUN = ['run', 'walk'];
export const isRun = (l) => RUN.includes(l.kind);

/* ---------- the road ---------- */
export function journey(today, start, race) {
  const day = diffDays(start, today) + 1;
  const length = race ? diffDays(start, race) + 1 : 0;
  return { day, left: race ? diffDays(today, race) : null, km: length > 1 ? Math.max(0, Math.min(100, ((day - 1) / (length - 1)) * 100)) : 0 };
}
export const kmAt = (d, start, race) => journey(d, start, race).km;
