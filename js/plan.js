// Reads the coach's text. Every problem comes back as a simple sentence.
import { parseFilm } from './film.js';
import { addDays, diffDays, fmtDate, isDate, isTime, isRest, isWhen, mins, prayerTimes, clock, t12, weekday } from './core.js';

const KINDS = ['run', 'walk', 'bike', 'swim', 'strength', 'sport', 'mobility', 'rest', 'other'];
const str = (v, max = 1500) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim().slice(0, max) : '');
const list = (v) => (Array.isArray(v) ? v : typeof v === 'string' && v.trim() ? [v] : []).map((x) => str(x)).filter(Boolean).slice(0, 40);

export function readJSON(text) {
  let t = String(text || '').trim();
  if (!t) throw new Error('There is nothing here yet. Paste the text from your coach first.');
  const a = t.indexOf('{'); const b = t.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('This does not look like a plan. It should start with { and end with }. Maybe a part is missing: copy the whole block again.');
  t = t.slice(a, b + 1);
  try { return JSON.parse(t); } catch { /* try the usual phone damage */ }
  try { return JSON.parse(t.replace(/[\u201c\u201d\u201e]/g, '"').replace(/\u00a0/g, ' ').replace(/,(\s*[}\]])/g, '$1')); } catch {
    throw new Error('The text is broken somewhere, or only a part was copied. Ask your coach to send the whole block again.');
  }
}

export function parsePlan(text, adjust = {}) {
  let raw;
  try { raw = readJSON(text); } catch (e) { return { errors: [e.message] }; }
  const errors = []; const warnings = [];
  if (raw.app === 'my-day-backup') return { errors: ['This is a backup file, not a weekly plan. Use More, then Backup.'] };
  if (raw.format !== 1) errors.push('The plan must say "format": 1.');
  const src = Array.isArray(raw.days) ? raw.days : [];
  if (!src.length && !raw.setup) errors.push('There are no days in this plan.');
  if (raw.film_plan === true) return { ...parseFilm(raw), warnings: [], days: {} };
  const src7 = src.length <= 7; const whole = raw.whole_plan === true; const max = 400; const start = isDate(raw.week_start) ? raw.week_start : null;
  if (src.length > max) errors.push(`There are ${src.length} days. 400 is the most.`);
  const menus = {}; for (const [k, v] of Object.entries(raw.menus && typeof raw.menus === 'object' ? raw.menus : {})) menus[k] = Array.isArray(v) ? v : [];
  if (src.length && raw.week_start !== undefined && raw.week_start !== null && !start) errors.push('The "week_start" date is missing or wrong. It should look like 2027-01-01.');
  const seen = new Set(); const days = {};
  src.slice(0, max).forEach((d, i) => {
    if (!d || !isDate(d.date)) { errors.push(`Day ${i + 1} has a wrong or missing date.`); return; }
    const name = fmtDate(d.date, { weekday: 'short', day: 'numeric', month: 'short' });
    if (seen.has(d.date)) { errors.push(`${name} is in the plan twice.`); return; }
    seen.add(d.date);
    if (isDate(raw.week_start)) {
      const n = diffDays(raw.week_start, d.date);
      if (src7 && !whole && (n < 0 || n >= 7)) errors.push(`${name} is not in the week that starts ${fmtDate(raw.week_start, { day: 'numeric', month: 'short' })}.`);
    }
    const time = (t, what) => {
      if (t === undefined || t === null) return '';
      if (isWhen(t)) return t;
      errors.push(`${name}: the time for "${what || 'an item'}" should look like 16:00${t ? `, not ${str(t, 20)}` : ''}.`);
      return '00:00';
    };
    const training = (Array.isArray(d.training) ? d.training : []).slice(0, 6).map((s) => {
      s = s || {};
      const title = str(s.title, 120);
      if (!title) errors.push(`${name}: a training session has no title.`);
      const kind = KINDS.includes(s.kind) ? s.kind : 'other';
      const m = Number(s.minutes);
      if (kind !== 'rest' && !(m >= 0 && m <= 1500)) errors.push(`${name}: "${title}" needs its minutes as a number.`);
      return {
        time: time(s.time, title), time_fasting: time(s.time_fasting, title), ...(Number(s.km) > 0 && Number(s.km) < 400 ? { km: Number(s.km) } : {}), title, kind, minutes: m || 0,
        why: str(s.why), warm_up: list(s.warm_up), do: list(s.do), effort: str(s.effort, 300), if_tired: str(s.if_tired), stop_if: str(s.stop_if),
      };
    });
    const pick = (own, name) => { if (Array.isArray(own)) return own; if (!name) return []; if (!menus[name]) errors.push(`${name}: this menu is not in the plan.`); return menus[name] || []; };
    const eat = (rows) => rows.slice(0, 10).map((m) => {
      m = m || {};
      const nm = str(m.name, 120);
      if (!nm) errors.push(`${name}: a meal has no name.`);
      return { time: time(m.time, nm), name: nm, ingredients: list(m.ingredients), how: list(m.how), prep_minutes: Number(m.prep_minutes) || 0, pack_for_work: m.pack_for_work === true };
    });
    const meals = eat(pick(d.meals, d.menu)); const fast = eat(pick(d.meals_fasting, d.menu_fasting)); const ms = d.mission;
    const mp = d.meal_prep || {}; const has = ['training', 'meal_prep', 'checklist', 'private_note', 'food_note', 'day_times'].filter((k) => k in d).concat('meals' in d || 'menu' in d ? 'meals' : [], 'meals_fasting' in d || 'menu_fasting' in d ? 'meals_fasting' : []);
    days[d.date] = {
      has, date: d.date, training, meals,
      meal_prep: { do_today: mp.do_today === true, steps: list(mp.steps), makes: str(mp.makes, 300) },
      checklist: (Array.isArray(d.checklist) ? d.checklist : []).slice(0, 8)
        .map((c) => (typeof c === 'object' && c ? { text: str(c.text, 160), how: list(c.how) } : { text: str(c, 160), how: [] })).filter((c) => c.text),
      private_note: str(d.private_note, 3000), food_note: str(d.food_note, 300),
      ...(fast.length ? { meals_fasting: fast } : {}),
      ...(d.day_times && (isTime(d.day_times.wake) || isTime(d.day_times.sleep)) ? { day_times: { wake: isTime(d.day_times.wake) ? d.day_times.wake : '', sleep: isTime(d.day_times.sleep) ? d.day_times.sleep : '' } } : {}),
      ...(ms && str(ms.text) ? { mission: { type: str(ms.type, 20) || 'Mission', title: str(ms.title, 80), text: str(ms.text, 400), box: ms.box === true } } : {}),
    };
    if (weekday(d.date) === 5) {
      const j = mins(clock(prayerTimes(d.date, adjust)[1].at));
      for (const s of training) if (isTime(s.time) && !isRest(s) && clashes(s, j)) warnings.push(`${name}: "${s.title}" at ${t12(s.time)} overlaps Jumu'ah (${t12(clock(prayerTimes(d.date, adjust)[1].at))}). Ask your coach for a new time.`);
    }
  });
  if (src.length && src.length < 7 && !whole) warnings.unshift(`Only ${src.length} day${src.length > 1 ? 's' : ''} in this plan. The other days stay as they are.`);
  const setup = raw.setup && typeof raw.setup === 'object' ? readSetup(raw.setup, errors) : null;
  if (errors.length) return { errors };
  return { errors: [], warnings, whole, week_start: start || (Object.keys(days).sort()[0] ?? null), note: str(raw.note, 500), days, setup };
}
// Jumu'ah: from 15 minutes before to an hour after.
export const clashes = (s, jumuahMins) => mins(s.time) < jumuahMins + 60 && mins(s.time) + (s.minutes || 30) > jumuahMins - 15;

function readSetup(s, errors) {
  const out = {};
  for (const k of ['start', 'race_date']) if (s[k] !== undefined) { if (isDate(s[k])) out[k] = s[k]; else errors.push(`Setup: "${k}" should look like 2027-01-01.`); }
  if (out.start && out.race_date && out.race_date <= out.start) errors.push('Setup: the race date must come after the start date.');
  for (const k of ['race_name', 'brand']) if (s[k]) out[k] = str(s[k], 40);
  const three = (v, k) => {
    if (v === undefined) return;
    if (!Array.isArray(v) || v.length !== 3) { errors.push(`Setup: "${k}" needs exactly 3 things.`); return; }
    out[k] = v.map((x) => ({ text: str(x?.text ?? x, 60), when: str(x?.when, 40) }));
    if (out[k].some((x) => !x.text)) errors.push(`Setup: one thing in "${k}" is empty.`);
  };
  three(s.three, 'three'); three(s.tiny, 'tiny'); three(s.fasting_tiny, 'fasting_tiny');
  const arr = (k, f) => { if (Array.isArray(s[k])) out[k] = s[k].filter((x) => x).slice(0, 80).map(f).filter(Boolean); };
  arr('gates', (g) => (isDate(g.date) ? { date: g.date, title: str(g.title, 120), up: Number(g.up) || 0 } : null));
  arr('weeks', (w) => (isDate(w.start) ? { n: Number(w.n) || 0, start: w.start, phase: str(w.phase, 40), type: str(w.type, 20), km: Number(w.km) || 0, longest: Number(w.longest) || 0, boss: str(w.boss, 60) } : null));
  arr('spares', (m) => (str(m.text) ? { type: str(m.type, 20), title: str(m.title, 80), text: str(m.text, 400) } : null));
  arr('peaks', (k) => str(k, 20)); arr('kit', (k) => str(k, 80)); arr('features', (f) => str(f, 20));
  if (s.day_times && isTime(s.day_times.sleep)) out.dayTimes = { on: true, wake: isTime(s.day_times.wake) ? s.day_times.wake : 'fajr', after: Math.max(0, Math.min(240, Number(s.day_times.after) || 0)), sleep: s.day_times.sleep };
  if (s.lines) out.lines = list(s.lines);
  if (Array.isArray(s.finish_lines)) {
    out.finish_lines = s.finish_lines.filter((f) => f && isDate(f.date) && str(f.title)).map((f) => ({ date: f.date, title: str(f.title, 60) })).sort((a, b) => (a.date < b.date ? -1 : 1));
  }
  return out;
}
export const weekDays = (start) => Array.from({ length: 7 }, (_, i) => addDays(start, i));
