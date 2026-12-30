// Everything lives in IndexedDB on this phone. One small key-value table.
import { addDays, diffDays, newDay } from './core.js';

const DB = 'my-day'; let db;
const wrap = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const done = (tx) => new Promise((ok, no) => { tx.oncomplete = () => ok(); tx.onerror = tx.onabort = () => no(tx.error || new Error('Could not save')); });

export const DEFAULTS = {
  start: null, race_date: null, race_name: '', brand: '',
  three: [{ text: 'Read one page', when: 'After I wake' }, { text: '25 minutes of focus', when: 'After lunch' }, { text: "Write tomorrow's first step", when: 'Before bed' }],
  tiny: [{ text: 'Read 3 lines', when: '' }, { text: 'Write one idea', when: '' }, { text: "Write tomorrow's first step", when: '' }],
  lines: ['One small step today.'], finish_lines: [], fasting_tiny: null, gates: [], peaks: [], weeks: [], spares: [], kit: [], kitDone: {}, features: ['missions', 'film', 'morning', 'evening', 'videos'], usual: {}, dayTimes: { on: false, wake: 'fajr', after: 20, sleep: '22:00' }, fasting: false,
  videos: [], videoGoal: 3, deadlines: [], shoes: [], box: [], passed: {}, seen: [], quran: { goal: 1, page: 0, end: null }, makeup: 0, reviewDay: 4, reviews: {}, junkFrom: null, focusEnd: null, later: null,
  show: false, friend: null, tickSound: true, hideWords: '', roadSeen: 0, weekly: {},
  adjust: {}, sound: true, hidden: false, lastBackup: null, firstUse: null, configured: false,
};
export const state = { settings: { ...DEFAULTS }, days: {}, plans: {}, films: {}, photos: {} };

export async function open() {
  const req = indexedDB.open(DB, 1);
  req.onupgradeneeded = () => req.result.createObjectStore('kv');
  db = await wrap(req);
  const os = db.transaction('kv').objectStore('kv');
  const [keys, vals] = await Promise.all([wrap(os.getAllKeys()), wrap(os.getAll())]);
  fill(Object.fromEntries(keys.map((k, i) => [k, vals[i]])));
}
function fill(kv) {
  state.settings = { ...DEFAULTS, ...(kv.settings || {}) }; state.days = {}; state.plans = {}; state.films = {}; state.photos = {};
  for (const [k, v] of Object.entries(kv)) {
    if (k.startsWith('day:')) state.days[k.slice(4)] = { ...newDay(), ...v };
    if (k.startsWith('plan:')) state.plans[k.slice(5)] = v;
    if (k.startsWith('film:')) state.films[k.slice(5)] = v;
    if (k.startsWith('photo:')) state.photos[k.slice(6)] = v;
  }
}
async function put(pairs) {
  const tx = db.transaction('kv', 'readwrite'); const os = tx.objectStore('kv');
  for (const [k, v] of pairs) os.put(structuredClone(v), k);
  await done(tx);
}
export const saveSettings = (patch) => { Object.assign(state.settings, patch); return put([['settings', state.settings]]); };
export const day = (d) => state.days[d] || newDay();
export function saveDay(d, rec) { state.days[d] = rec; return put([[`day:${d}`, rec]]); }

// Only plan keys (and setup, if I agree) are written. Days are never touched.
export async function savePlan(plan, useSetup) {
  const next = useSetup && plan.setup ? { ...state.settings, ...plan.setup, configured: true } : state.settings;
  if (useSetup && plan.setup?.features && state.settings.configured) next.features = [...new Set([...state.settings.features, ...plan.setup.features])];
  const start = (d) => (plan.whole || Object.keys(plan.days).length > 7 ? addDays(plan.week_start, Math.floor(diffDays(plan.week_start, d) / 7) * 7) : plan.week_start);
  // A corrected week from the coach has no missions in it, so the day keeps the one it had.
  const out = Object.entries(plan.days).map(([d, p]) => { const old = state.plans[d]; const { has, ...rest } = p; p = rest; if (old && has) for (const k of ['training', 'meals', 'meals_fasting', 'meal_prep', 'checklist', 'private_note', 'food_note', 'day_times']) if (!has.includes(k) && old[k] !== undefined) p[k] = old[k]; // what a correction does not talk about stays
    const m = p.mission || old?.mission; return [d, { ...p, ...(m ? { mission: m } : {}), week_start: (!plan.whole && old?.week_start) || start(d), week_note: plan.note || old?.week_note || '' }]; });
  await put([...out.map(([d, p]) => [`plan:${d}`, p]), ['settings', next]]);
  state.settings = next; for (const [d, p] of out) state.plans[d] = p;
}
// The editor's film list. It never touches training, food or ticks.
export async function saveFilm(film) { await put(Object.entries(film).map(([d, v]) => [`film:${d}`, v])); Object.assign(state.films, film); }
export async function savePhoto(name, data) { await put([[`photo:${name}`, data]]); state.photos[name] = data; }
export const backup = () => JSON.stringify({ app: 'my-day-backup', version: 1, made: new Date().toISOString(), settings: state.settings, days: state.days, plans: state.plans, films: state.films, photos: state.photos });
export function readBackup(text) {
  let b; try { b = JSON.parse(text); } catch { throw new Error('This file is broken or not complete. Nothing was changed.'); }
  const obj = (x) => x && typeof x === 'object' && !Array.isArray(x);
  if (b?.app !== 'my-day-backup' || !obj(b.settings) || !obj(b.days) || !obj(b.plans)) throw new Error('This is not a backup from this app. Nothing was changed.');
  const key = /^\d{4}-\d\d-\d\d$/;
  for (const [d, r] of Object.entries(b.days)) if (!key.test(d) || !obj(r) || !Array.isArray(r.ticks) || !Array.isArray(r.tiny)) throw new Error('A day in this backup is damaged. Nothing was changed.');
  for (const [d, p] of Object.entries(b.plans)) if (!key.test(d) || !obj(p) || !Array.isArray(p.training) || !Array.isArray(p.meals)) throw new Error('The plan in this backup is damaged. Nothing was changed.');
  for (const [d, f] of Object.entries(b.films || {})) if (!key.test(d) || !obj(f) || !Array.isArray(f.shots) || !Array.isArray(f.questions)) throw new Error('The film list in this backup is damaged. Nothing was changed.');
  for (const v of Object.values(b.photos || {})) if (typeof v !== 'string' || !v.startsWith('data:image/jpeg;base64,')) throw new Error('A photo in this backup is damaged. Nothing was changed.');
  return b;
}
export async function restore(b) {
  const kv = { settings: b.settings };
  for (const [d, v] of Object.entries(b.days)) kv[`day:${d}`] = v;
  for (const [d, v] of Object.entries(b.plans)) kv[`plan:${d}`] = v;
  for (const [d, v] of Object.entries(b.films || {})) kv[`film:${d}`] = v;
  for (const [n, v] of Object.entries(b.photos || {})) kv[`photo:${n}`] = v;
  const tx = db.transaction('kv', 'readwrite'); const os = tx.objectStore('kv');
  os.clear(); for (const [k, v] of Object.entries(kv)) os.put(v, k); // one transaction: all or nothing
  await done(tx); fill(kv);
}
export async function wipe() { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').clear(); await done(tx); fill({}); }
