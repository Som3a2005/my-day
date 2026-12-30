// Change one day from the phone: training, food, film. And the race date.
import * as C from './core.js';
import * as DB from './store.js';
import { parsePlan } from './plan.js';
import { WHEN, parseFilm } from './film.js';
import { ask, h, sheet, toast } from './ui.js';

const { state } = DB; const set = () => state.settings; const KINDS = ['run', 'walk', 'bike', 'swim', 'strength', 'sport', 'mobility', 'rest'];
export function makeChange({ go, save, bar, render }) {
  let tab = 'training'; let draft = null; const done = (p, d) => save(p).then(() => { draft = null; go(`day/${d}`); toast('Changed. Your ticks are untouched.'); });
  const lines = (v) => String(v).split('\n').map((x) => x.trim()).filter(Boolean); let uid = 0;
  const inp = (o, k, l, type = 'text', extra = {}) => { const id = `c${++uid}`; return h('div', {}, h('label', { for: id }, l), h('input', { id, type, value: o[k] ?? '', autocomplete: 'off', oninput: (e) => { o[k] = e.target.value; }, ...extra })); };
  const area = (o, k, l) => { const id = `c${++uid}`; return h('div', {}, h('label', { for: id }, l), h('textarea', { id, value: Array.isArray(o[k]) ? o[k].join('\n') : o[k] || '', oninput: (e) => { o[k] = e.target.value; } })); };
  const pick = (o, k, l, list) => { const id = `c${++uid}`; const x = h('select', { id, onchange: (e) => { o[k] = e.target.value; } }, list.map((v) => h('option', { value: v }, v))); x.value = o[k]; return h('div', {}, h('label', { for: id }, l), x); };
  const fail = (e) => sheet('Not saved yet', (close) => [h('ul', {}, e.slice(0, 6).map((t) => h('li', {}, t))), h('button', { class: 'btn', onclick: close }, 'OK')]);
  const num = (v) => Number(String(v ?? '').replace(/[٠-٩]/g, (c) => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[,٫]/g, '.')) || 0;
  function vChange(d) {
    if (!C.isDate(d)) return [bar('Change a day', 'cal'), h('div', { class: 'pad' }, h('p', {}, 'Open a day in the calendar first.'))];
    const p = state.plans[d]; const fast = set().fasting && p?.meals_fasting; const mk = fast ? 'meals_fasting' : 'meals';
    if (draft?.d !== d) tab = 'training';
    if (draft?.d !== d) draft = { d, training: structuredClone(p?.training || []), food: structuredClone(p?.[mk] || []), film: structuredClone(state.films[d] || { title: '', story: '', shots: [], questions: [] }) };
    const plan = (patch) => { const r = parsePlan(JSON.stringify({ format: 1, days: [{ date: d, ...patch }] }), set().adjust); if (r.errors.length) return fail(r.errors); done(DB.savePlan(r, false), d); };
    const rm = (l, i) => h('button', { class: 'txt', onclick: () => { l.splice(i, 1); render(); } }, 'Remove'); let T;
    if (tab === 'training') T = [draft.training.map((x, i) => h('div', { class: 'cbox' }, inp(x, 'title', 'Name'), h('div', { class: 'two' }, pick(x, 'kind', 'Kind', KINDS), inp(x, 'time', 'Time', 'time')), h('div', { class: 'two' }, inp(x, 'minutes', 'Minutes', 'text', { inputmode: 'numeric' }), inp(x, 'km', 'Km', 'text', { inputmode: 'decimal' })), area(x, 'do', 'What to do, one line for each step'), rm(draft.training, i))),
      h('button', { class: 'btn', onclick: () => { draft.training.push({ title: '', kind: 'run', time: '', minutes: 30, do: [] }); render(); } }, 'Add a session'), h('button', { class: 'btn', onclick: () => { draft.training = [{ title: 'Rest day', kind: 'rest', time: '', minutes: 0, do: [] }]; render(); } }, 'Make it a rest day'), h('button', { class: 'btn', onclick: () => swap(d) }, 'Swap training with another day'),
      h('button', { class: 'btn go', onclick: () => plan({ training: draft.training.map((x) => ({ ...x, minutes: num(x.minutes), km: num(x.km), do: Array.isArray(x.do) ? x.do : lines(x.do) })) }) }, 'Save the training')];
    else if (tab === 'food') T = [fast && h('p', {}, 'Fasting day'), draft.food.map((x, i) => h('div', { class: 'cbox' }, inp(x, 'name', 'Meal'), C.isTime(x.time) || !x.time ? inp(x, 'time', 'Time', 'time') : h('p', {}, h('small', {}, `Time: ${x.time.replace(/_/g, ' ')}. `)), area(x, 'ingredients', 'What you need, one line each'), area(x, 'how', 'How to make it, one line for each step'), rm(draft.food, i))), h('button', { class: 'btn', onclick: () => { draft.food.push({ name: '', time: '', ingredients: [], how: [] }); render(); } }, 'Add a meal'),
      h('button', { class: 'btn go', onclick: () => plan({ [mk]: draft.food.map((x) => ({ ...x, ingredients: Array.isArray(x.ingredients) ? x.ingredients : lines(x.ingredients), how: Array.isArray(x.how) ? x.how : lines(x.how) })) }) }, 'Save the food')];
    else T = [inp(draft.film, 'title', 'Title'), area(draft.film, 'story', 'Story'), draft.film.shots.map((x, i) => h('div', { class: 'cbox' }, area(x, 'what', `Shot ${i + 1}: what`), area(x, 'how', 'How'), pick(x, 'when', 'When', WHEN), rm(draft.film.shots, i))), h('button', { class: 'btn', onclick: () => { draft.film.shots.push({ what: '', how: '', when: 'Any time' }); render(); } }, 'Add a shot'), area(draft.film, 'questions', 'Questions, one on each line'),
      h('button', { class: 'btn go', onclick: () => { const f = draft.film; const r = parseFilm({ days: [{ ...f, date: d, questions: Array.isArray(f.questions) ? f.questions : lines(f.questions) }] }); if (r.errors.length) return fail(r.errors); done(DB.saveFilm(r.film), d); } }, 'Save the film list')];
    return [bar('Change this day', `day/${d}`), h('div', { class: 'pad' }, h('p', {}, C.fmtDate(d)), h('div', { class: 'seg' }, [['training', 'Training'], ['food', 'Food'], ['film', 'Film']].map(([k, n]) => h('button', { class: tab === k ? 'on' : '', 'aria-pressed': String(tab === k), onclick: () => { tab = k; render(); } }, n))), T)];
  }
  const swap = (d) => sheet('Swap training', (close) => { const i = h('input', { id: 'sd', type: 'date', value: C.addDays(d, 1) }); return [h('p', {}, 'Only the training moves.'), h('label', { for: 'sd' }, 'With this day'), i, h('br'), h('br'), h('button', { class: 'btn go', onclick: () => { const b = i.value; if (!C.isDate(b) || b === d || !state.plans[b] || !state.plans[d]) { toast('Choose another day that has a plan.'); return; } close(); const r = parsePlan(JSON.stringify({ format: 1, days: [{ date: d, training: state.plans[b].training }, { date: b, training: state.plans[d].training }] }), set().adjust); if (r.errors.length) return fail(r.errors); done(DB.savePlan(r, false), d); } }, 'Swap them')]; });
  function vDates() {
    const v = { race_date: set().race_date || '', race_name: set().race_name };
    return [bar('My race date', 'more'), h('div', { class: 'pad' }, h('p', {}, 'Moves the countdown and the road. Import new files for the training and film.'), inp(v, 'race_date', 'Race day', 'date'), inp(v, 'race_name', 'Name', 'text', { maxlength: 40 }), h('br'), h('button', { class: 'btn go', onclick: () => {
      if (!C.isDate(v.race_date) || v.race_date <= set().start) { toast('The race must be after day 1.'); return; } const old = set().race_date; const go2 = () => save(DB.saveSettings({ race_date: v.race_date, race_name: v.race_name.trim(), finish_lines: set().finish_lines.map((f) => (f.date === old ? { ...f, date: v.race_date } : f)).sort((a, b) => (a.date < b.date ? -1 : 1)) })).then(() => { go('more'); toast('Saved'); }); if (old && v.race_date !== old) ask('Change the race date?', `From ${C.fmtDate(old)} to ${C.fmtDate(v.race_date)}.`, 'Change it', go2); else go2();
    } }, 'Save'))];
  }
  return { change: vChange, dates: vDates };
}
