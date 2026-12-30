// The switchable features: their rows on Today and their own screens.
import * as C from './core.js';
import * as DB from './store.js';
import { FEATURES, badges, boss, brain, rings, weekOf } from './features.js';
import { sleepHours } from './reports.js';
import { editorPrompt, filmOf } from './film.js';
import { ask, chime, copy, h, icon, s, sheet, toast } from './ui.js';

const { state } = DB; const set = () => state.settings; const id = () => `${Date.now()}${Math.floor(Math.random() * 1e4)}`;
export const on = (f) => set().features.includes(f);
const STAGE = ['Idea', 'Script', 'Filmed', 'Edited', 'Posted'];

export function make({ go, edit, save, bar, today, weekStart, editable, tickBox, win }) {
  const put = (patch) => save(DB.saveSettings(patch)); const pad = (...k) => h('div', { class: 'pad' }, ...k); const bing = () => chime([660], set().sound); const nowT = () => C.clock(new Date());
  const row = (title, sub, tap, end, cls = '') => h('div', { class: `row ${cls}` }, h('button', { class: 'go nt', onclick: tap }, h('span', { class: 'pv' }, h('b', {}, title), sub && h('small', {}, sub))), end || h('span', { class: 'end' }, icon('chev', '#a89f8b')));
  const seg = (list, cur, fn) => h('div', { class: 'seg' }, list.map(([v, n]) => h('button', { class: v === cur ? 'on' : '', 'aria-pressed': String(v === cur), onclick: () => fn(v) }, n)));
  const quiet = (o, k, type = 'text', extra = {}) => h('input', { type, value: o[k] ?? '', ...extra });
  const plus = (label, fn, text = '+1') => h('button', { class: 'plus', 'aria-label': label, onclick: fn }, text);

  /* ---------- the daily mission: sealed until I open it ---------- */
  const WHY = { Film: 'Small clips you collect for your videos. You do not have to post it.', People: 'Big goals are easier with people near you.', Learn: 'A little for your studies or your channel.', Mind: 'A calm head runs further.', Skill: 'One small skill each week is 46 in a year.', Kindness: 'It is for them, not for the app.', Reset: 'Order outside, quiet inside.' };
  const filmHow = (m) => sheet(m.title, () => [h('p', {}, m.text), h('ol', {}, ['Open the Camera on your phone and choose Video.', 'Hold the phone sideways for YouTube, or upright for a Short.', 'Point it at what the card says. Press record. You can talk only if the card asks for it.', 'Stop, and save the clip in an album called My year.', 'Come back here and tap Done.'].map((x) => h('li', {}, x))), h('p', {}, WHY.Film)]);
  const missionOf = (d) => { const r = DB.day(d).mission; const m = state.plans[d]?.mission; const sp = set().spares; return m ? (r?.alt >= 0 && sp.length ? sp[r.alt % sp.length] : m) : null; };
  function mission(d) {
    const m = missionOf(d); if (m?.type === 'Film' && on('film') && filmOf(state, d)) return null; // the editor decides what is filmed
    const r = DB.day(d).mission || {}; if (!m || !on('missions')) return null;
    if (d > today()) return h('div', { class: 'seal shut' }, h('small', {}, 'Opens on the day'));
    if (!r.open && !r.done) return h('button', { class: 'seal', onclick: () => { chime([392, 523], set().sound); edit(d, (x) => { x.mission = { ...x.mission, open: true }; }); } }, h('b', {}, "Today's mission"), h('span', {}, m.type));
    const finish = (text) => {
      if (m.box) DB.saveSettings({ box: [...set().box.filter((b) => b.d !== d), { d, title: m.title, text }] });
      edit(d, (x) => { x.mission = { ...x.mission, open: true, done: true }; }).then(() => { chime([523, 784], set().sound); toast(m.box ? 'Locked. It opens on race day. +15 XP' : 'Mission done. +15 XP'); });
    };
    return h('div', { class: `seal open${r.done ? ' fin' : ''}` }, h('span', { class: 'ty' }, m.type), h('b', { class: 'pv' }, m.title), r.done && m.box ? h('p', {}, 'Locked until race day.') : h('p', { class: 'pv' }, m.text), !r.done && WHY[m.type] && h('p', { class: 'why' }, WHY[m.type]), !r.done && m.type === 'Film' && h('button', { class: 'txt', onclick: () => filmHow(m) }, 'Show me how'),
      r.done ? h('button', { class: 'txt', onclick: () => { if (m.box) DB.saveSettings({ box: set().box.filter((b) => b.d !== d) }); edit(d, (x) => { x.mission.done = false; }); } }, 'Done. Tap to undo') : h('div', { class: 'duo' },
        h('button', { class: 'btn dark', onclick: () => (m.box ? sheet(m.title, (close) => { const t = h('textarea', { 'aria-label': m.title, maxlength: 2000 }); return [h('p', {}, m.text), h('br'), t, h('br'), h('br'), h('button', { class: 'btn go', onclick: () => { if (!t.value.trim()) { t.focus(); return; } close(); finish(t.value.trim()); } }, 'Lock it until race day')]; }) : finish()) }, m.box ? 'Write it' : 'Done'),
        set().spares.length ? h('button', { class: 'txt', onclick: () => edit(d, (x) => { x.mission = { ...x.mission, open: true, alt: ((x.mission?.alt ?? (C.diffDays('2027-01-01', d) * 5 - 1)) + 1 + 6000) % set().spares.length }; }) }, 'A smaller one') : null));
  }

  /* ---------- what to film ---------- */
  let ep = 0;
  function vEditor() {
    const st = set(); const base = weekStart(st.start && today() < st.start ? st.start : today()); const ds = Object.keys(state.plans).filter((d) => d >= base).sort(); const all = ds.length ? C.diffDays(base, ds.at(-1)) + 1 : 28; const n = ep ? 28 : all; const text = editorPrompt(state, base, n); const has = ds.filter((d) => state.films[d]).length;
    return [bar('Message for my editor', 'more'), pad(h('p', {}, 'Send it, then import the answer.'), seg([[0, 'My whole plan'], [1, 'Next 4 weeks']], ep, (x) => { ep = x; go('editor', true); }), h('p', {}, `${has} of ${ds.length} days have a film list.`), h('button', { class: 'btn go', onclick: () => copy(text) }, 'Copy the message'), h('pre', {}, text))];
  }

  /* ---------- rows on Today ---------- */
  function top(d) {
    const t = nowT(); const r = DB.day(d); const out = []; const pt = C.prayerTimes(d, set().adjust);
    if (on('rings')) { const g = rings(state, d); const ring = (v, c, i) => [s('circle', { cx: 26, cy: 26, r: 22 - i * 7, fill: 'none', stroke: '#2b2822', 'stroke-width': 5 }), v > 0 && s('circle', { cx: 26, cy: 26, r: 22 - i * 7, fill: 'none', stroke: c, 'stroke-width': 5, 'stroke-linecap': 'round', pathLength: 100, 'stroke-dasharray': `${v * 100} 100`, transform: 'rotate(-90 26 26)' })];
      out.push(h('div', { class: 'rings', role: 'img', 'aria-label': `Day score ${g.score}` }, s('svg', { viewBox: '0 0 52 52', width: 62, height: 62 }, ring(g.move, '#C9A957', 0), ring(g.eat, '#EFE6D2', 1), ring(g.grow, '#3FBF6B', 2)), h('div', {}, h('b', {}, `${g.score}`), h('small', {}, 'day score')), h('div', { class: 'lg' }, h('span', { class: 'a' }, 'Move'), h('span', { class: 'b' }, 'Eat'), h('span', { class: 'c3' }, 'Grow')))); }
    if (set().fasting && on('ramadan')) { const fj = pt[0].at; const mg = pt[3].at; out.push(h('div', { class: 'note' }, h('b', {}, `Iftar ${C.t12(C.clock(mg))}`), h('p', {}, `Suhoor before Fajr tomorrow, ${C.t12(C.clock(C.prayerTimes(C.addDays(d, 1), set().adjust)[0].at))}. No hard training while you fast.`))); }
    else if (on('ramadan') && !set().fasting && d >= '2027-02-05' && d <= '2027-02-12') out.push(row('Ramadan is close', 'Start the mode when it is announced', () => go('build')));
    if (on('sleep') && !r.sleep?.wake && C.mins(t) < 960) out.push(h('div', { class: 'row' }, h('span', { class: 'go nt' }, h('b', {}, 'Good morning')), h('button', { class: 'plus wide', onclick: () => { bing(); edit(d, (x) => { x.sleep = { bed: DB.day(C.addDays(d, -1)).bedAt || x.sleep?.bed || '', wake: nowT() }; }); } }, 'I woke up')));
    if (on('morning') && !r.pages.m?.at && new Date() < pt[3].at) out.push(row('Morning page', '1 minute', () => go(`page/m/${d}`)));
    return out;
  }
  function mid(d) {
    const r = DB.day(d); const out = []; const st = set();
    if (on('water')) { const n = r.water || 0; const wait = st.fasting && new Date() < C.prayerTimes(d, st.adjust)[3].at; out.push(h('div', { class: 'row' }, h('button', { class: 'go nt', onclick: () => n && edit(d, (x) => { x.water = Math.max(0, n - 1); }) }, h('span', {}, h('b', {}, `Water: ${n} of 12`), h('small', {}, wait ? 'From iftar to suhoor' : n ? 'Glasses. Tap here to take one back' : 'Glasses of 250 ml'))), !wait && plus('Add a glass of water', () => { bing(); edit(d, (x) => { x.water = n + 1; }); }))); }
    if (on('quran')) { const q = quranDay(d); out.push(h('div', { class: 'row' }, h('button', { class: 'go nt', onclick: () => go('quran') }, h('span', { class: 'pv' }, h('b', {}, `Quran: ${r.quran || 0} of ${q.goal} page${q.goal > 1 ? 's' : ''}`), h('small', {}, st.quran.end ? `Khatma: page ${st.quran.page} of 604` : 'Today'))), plus('One more page', () => { edit(d, (x) => { x.quran = (x.quran || 0) + 1; }); put({ quran: { ...st.quran, page: Math.min(604, st.quran.page + 1) } }); }))); }
    if (on('adhkar')) out.push(h('div', { class: 'row' }, h('span', { class: 'go nt' }, h('b', {}, 'Adhkar')), ['Morning', 'Evening'].map((n) => h('button', { class: `chip${r.adhkar?.[n[0]] ? ' on' : ''} pv`, 'aria-pressed': String(!!r.adhkar?.[n[0]]), onclick: () => edit(d, (x) => { x.adhkar = { ...x.adhkar, [n[0]]: !x.adhkar?.[n[0]] }; }) }, n))));
    if (on('junk')) { const j = junk(d); out.push(row(`${j.now} day${j.now === 1 ? '' : 's'} without junk food`, `Best: ${j.best}`, () => sheet('No junk food', (close) => [h('p', {}, `Best so far: ${j.best} days. A slip is one slip. Your best stays.`), h('br'), h('button', { class: 'btn', onclick: () => { close(); edit(d, (x) => { x.junk = !x.junk; }); } }, r.junk ? 'Take it back, I had none' : 'I had some today'), h('button', { class: 'btn quiet', onclick: close }, 'Close')]))); }
    if (on('body')) out.push(row('How is my body?', r.body ? [r.body.energy && `energy ${r.body.energy}`, r.body.mood && `mood ${r.body.mood}`].filter(Boolean).join(', ') || 'Saved' : 'Two taps', () => bodySheet(d)));
    if (on('videos')) { const wk = weekStart(d); const posted = st.videos.filter((v) => v.posted >= wk && v.posted <= C.addDays(wk, 6)).length; const nx = [...st.videos].filter((v) => v.stage < 4).sort((a, b) => b.stage - a.stage)[0]; out.push(row(nx ? nx.title : 'Add your next video', `${nx ? `${STAGE[nx.stage]}. ` : ''}${posted} of ${st.videoGoal} posted this week`, () => go('videos'))); }
    if (on('deadlines')) for (const x of st.deadlines.filter((q) => !q.done && q.date >= d && C.diffDays(d, q.date) <= 7).sort((a, b) => (a.date < b.date ? -1 : 1)).slice(0, 2)) { const n = C.diffDays(d, x.date); out.push(row(x.name, n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${n} days`, () => go('deadlines'))); }
    if (on('focus')) out.push(row('Focus timer', st.focusEnd > Date.now() ? 'Running now' : r.focus ? `${r.focus} minutes today` : '25 or 50 minutes', () => go('focus')));
    const b = on('boss') && boss(state, d); if (b) out.push(h('button', { class: `boss${b.beaten ? ' won' : ''}`, onclick: () => go('road') }, h('span', {}, h('b', {}, b.boss), h('small', {}, b.beaten ? 'Beaten this week' : `${b.left} more session${b.left === 1 ? '' : 's'} to beat it`)), bars(b)));
    return out;
  }
  const bars = (b) => h('span', { class: 'hp', role: 'img', 'aria-label': `${b.left} of ${b.need} left` }, Array.from({ length: b.need }, (_, i) => h('i', { class: i < b.left ? 'f' : '' })));
  function end(d) {
    const r = DB.day(d); const out = []; const pt = C.prayerTimes(d, set().adjust); const eve = new Date() >= pt[2].at;
    if (on('evening') && eve && !r.pages.e?.at) out.push(row('Evening page', '1 minute, then close the day', () => go(`page/e/${d}`)));
    if (on('review') && eve && C.weekday(d) === set().reviewDay && !set().reviews[weekStart(d)]) out.push(row('Weekly review', '5 minutes', () => go('review')));
    if (on('sleep') && !r.bedAt && new Date() >= pt[4].at) out.push(h('div', { class: 'row' }, h('span', { class: 'go nt' }, h('b', {}, 'Phone away?')), h('button', { class: 'plus wide', onclick: () => edit(d, (x) => { x.bedAt = nowT(); }).then(() => toast('Good night')) }, 'Going to bed')));
    return out;
  }
  // One new idea a week, never more.
  function suggest(d) {
    const st = set(); const since = st.later || st.start; if (C.diffDays(since, d) < 7) return null; const f = FEATURES.find((x) => !on(x[0]) && x[0] !== 'ramadan'); if (!f) return null;
    return h('div', { class: 'note' }, h('b', {}, `Ready for one more? ${f[1]}`), h('p', {}, `${f[2]}.`), h('div', { class: 'duo' }, h('button', { class: 'btn go', onclick: () => put({ features: [...st.features, f[0]], later: d }) }, 'Add it'), h('button', { class: 'btn quiet', onclick: () => put({ later: d }) }, 'Later')));
  }
  function junk(d) { const st = set(); const from = st.junkFrom || st.start; let now = 0; let best = 0; for (let x = from; x <= d; x = C.addDays(x, 1)) { if (state.days[x]?.junk) now = 0; else now++; best = Math.max(best, now); } return { now, best }; }
  function quranDay(d) { const q = set().quran; if (!q.end || q.end < d) return { goal: q.goal }; const doneToday = DB.day(d).quran || 0; return { goal: Math.max(1, Math.ceil((604 - q.page + doneToday) / (C.diffDays(d, q.end) + 1))) }; }

  function bodySheet(d) {
    const v = { ...(DB.day(d).body || {}) }; const lastKg = Object.entries(state.days).filter(([x, r]) => r.body?.weight && x !== d && C.diffDays(x, d) < 7 && x < d).length;
    sheet('How is my body?', (close) => { const box = h('div'); const five = (k, l) => [h('label', {}, l), h('div', { class: 'ten e' }, [1, 2, 3, 4, 5].map((n) => h('button', { class: v[k] === n ? 'on' : '', onclick: () => { v[k] = n; draw(); } }, n)))];
      const kg = h('input', { type: 'text', inputmode: 'decimal', id: 'kg', value: v.weight || '' });
      const draw = () => { const cur = kg.value; box.replaceChildren(...[five('energy', 'Energy. 5 is full of energy'), five('mood', 'Mood. 5 is great'), !lastKg && [h('label', { for: 'kg' }, 'Weight this week in kg, if you want'), kg], v.mood && v.mood <= 2 && h('p', { class: 'mt' }, 'Heavy days happen. Tell one person you trust how you feel.'), h('br'), h('button', { class: 'btn go', onclick: () => { const w = Number(kg.value.replace(',', '.')); if (w > 30 && w < 300) v.weight = w; else delete v.weight; close(); edit(d, (x) => { x.body = v; }); } }, 'Save')].flat(3).filter(Boolean)); kg.value = cur; };
      draw(); return box; });
  }

  /* ---------- morning and evening page ---------- */
  function vPage(k, d) {
    if (!C.isDate(d) || !'me'.includes(k)) return vBuild(); const r = DB.day(d); const p = { ...(r.pages[k] || {}) }; let t;
    const F = k === 'm' ? [['aim', 'My intention for today'], ['t1', 'If I do only one thing'], ['t2', 'Then'], ['t3', 'And maybe'], ['thx', 'One thing I am grateful for']] : [['well', 'What went well?'], ['better', 'What would I do better?'], ['hamd', 'Alhamdulillah for'], ['step', "Tomorrow's first step"]];
    const keep = () => { clearTimeout(t); const x = structuredClone(DB.day(d)); x.pages[k] = { ...x.pages[k], ...p }; DB.saveDay(d, x).catch(() => toast('Could not save')); };
    const y = DB.day(C.addDays(d, -1)).pages.e?.step; const lines = set().lines;
    return [bar(k === 'm' ? 'Morning page' : 'Evening page', ''), pad(k === 'm' ? [lines.length ? h('p', { class: 'say' }, lines[Math.abs(C.diffDays('2026-01-01', d)) % lines.length]) : null, y && h('div', { class: 'note' }, h('small', {}, 'Last night you wrote'), h('b', {}, y))] : null,
      F.map(([f, l]) => [h('label', { for: `p${f}` }, l), h('input', { id: `p${f}`, type: 'text', maxlength: 300, value: p[f] || '', oninput: (e) => { p[f] = e.target.value; clearTimeout(t); t = setTimeout(keep, 400); }, onblur: keep })]), h('br'), h('br'),
      h('button', { class: 'btn go', onclick: () => {
        clearTimeout(t); if (!F.some(([f]) => p[f]?.trim())) { toast('One word is enough.'); return; } p.at ||= nowT(); const was = C.kept(DB.day(d));
        edit(d, (x) => { x.pages[k] = p; if (k === 'e' && p.step?.trim() && editable(d)) { x.snap ||= { three: set().three, tiny: set().tiny }; x.snap.three.forEach((q, i) => { if (/tomorrow.s first step/i.test(q.text)) x.ticks[i] = true; }); x.snap.tiny.forEach((q, i) => { if (x.mode === 'min' && /tomorrow.s first step/i.test(q.text)) x.tiny[i] = true; }); } }).then(() => { go(''); if (!was && C.kept(DB.day(d))) win(d); else { bing(); toast('Saved. +10 XP'); } });
      } }, k === 'm' ? 'Start my day' : 'Done'))];
  }
  const readPages = (d) => { const r = DB.day(d); const L = [['m', 'Morning', ['aim', 't1', 't2', 't3', 'thx']], ['e', 'Evening', ['well', 'better', 'hamd', 'step']]]; const any = L.filter(([k]) => r.pages[k]?.at); return any.length ? [h('h2', {}, 'My pages'), any.map(([k, n, f]) => h('details', {}, h('summary', {}, h('b', {}, n)), h('div', { class: 'in' }, f.map((x) => r.pages[k][x] && h('p', {}, r.pages[k][x])), h('button', { class: 'txt', onclick: () => go(`page/${k}/${d}`) }, 'Change'))))] : null; };

  /* ---------- videos ---------- */
  function vVideos() {
    const st = set(); const upd = (v, p) => put({ videos: st.videos.map((x) => (x.id === v.id ? { ...x, ...p } : x)) }); const name = h('input', { type: 'text', id: 'nv', placeholder: 'New idea', maxlength: 100, 'aria-label': 'New video idea', onkeydown: (e) => { if (e.key === 'Enter') add(); } });
    const add = () => { if (!name.value.trim()) { name.focus(); return; } put({ videos: [{ id: id(), title: name.value.trim(), stage: 0 }, ...st.videos] }); };
    const next = (v) => { if (v.stage === 1 && !(v.title2 && v.thumb)) { toast('First decide the title and the thumbnail.'); return; } const n = v.stage + 1; upd(v, { stage: n, ...(n === 4 ? { posted: today() } : {}) }).then(() => { chime(n === 4 ? [523, 659, 784] : [660], st.sound); if (n === 4) toast('Posted. Well done.'); }); };
    const wk = weekStart(today()); const posted = st.videos.filter((v) => v.posted >= wk && v.posted <= C.addDays(wk, 6)).length; const live = st.videos.filter((v) => v.stage < 4).sort((a, b) => b.stage - a.stage); const old = st.videos.filter((v) => v.stage === 4);
    return [bar('Videos', ''), pad(h('div', { class: 'big' }, `${posted} of ${st.videoGoal}`), h('p', {}, 'posted this week'), h('div', { class: 'addl' }, name, h('button', { class: 'plus', 'aria-label': 'Add this idea', onclick: add }, '+')),
      live.map((v) => h('div', { class: 'vid' }, h('div', { class: 'vt' }, h('b', { class: 'pv' }, v.title), h('button', { class: 'end', 'aria-label': `Remove ${v.title}`, onclick: () => ask('Remove this video?', v.title, 'Remove', () => put({ videos: set().videos.filter((x) => x.id !== v.id) })) }, icon('dash', '#a89f8b'))), h('div', { class: 'steps5', role: 'img', 'aria-label': STAGE[v.stage] }, STAGE.map((n, i) => h('i', { class: i <= v.stage ? 'on' : '' }))),
        v.stage === 1 && h('div', { class: 'duo' }, [['title2', 'Title is clear'], ['thumb', 'Thumbnail is clear']].map(([k, n]) => h('button', { class: `chip${v[k] ? ' on' : ''}`, 'aria-pressed': String(!!v[k]), onclick: () => upd(v, { [k]: !v[k] }) }, n))), h('div', { class: 'duo' }, h('button', { class: 'btn go', onclick: () => next(v) }, `${['Script is ready', 'I filmed it', 'I edited it', 'I posted it'][v.stage]}`), v.stage > 0 ? h('button', { class: 'txt', onclick: () => upd(v, { stage: v.stage - 1 }) }, 'Go back') : null))),
      !live.length && h('p', {}, 'Write the first idea. One line is enough.'), old.length ? [h('h2', {}, 'Posted'), old.slice(0, 20).map((v) => h('div', { class: 'stat' }, h('span', { class: 'pv' }, v.title), h('small', {}, C.fmtDate(v.posted, { day: 'numeric', month: 'short' }))))] : null,
      h('h2', {}, 'My goal each week'), seg([1, 2, 3, 4, 5].map((n) => [n, n]), st.videoGoal, (n) => put({ videoGoal: n })))];
  }
  function vDeadlines() {
    const st = set(); const n = h('input', { type: 'text', id: 'dn', maxlength: 100 }); const dt = h('input', { type: 'date', id: 'dd' });
    return [bar('Deadlines', ''), pad([...st.deadlines].sort((a, b) => a.done - b.done || (a.date < b.date ? -1 : 1)).map((x) => { const k = C.diffDays(today(), x.date); const up = () => { bing(); put({ deadlines: st.deadlines.map((q) => (q.id === x.id ? { ...q, done: !q.done } : q)) }); }; return h('div', { class: 'row' }, h('button', { class: `item${x.done ? ' done' : ''}`, role: 'checkbox', 'aria-checked': String(!!x.done), onclick: up }, tickBox(x.done), h('span', {}, h('b', {}, x.name), h('small', {}, x.done ? 'Done' : `${C.fmtDate(x.date, { weekday: 'short', day: 'numeric', month: 'short' })}${k >= 0 ? `, ${k} day${k === 1 ? '' : 's'} left` : ''}`))), h('button', { class: 'end', 'aria-label': `Remove ${x.name}`, onclick: () => put({ deadlines: st.deadlines.filter((q) => q.id !== x.id) }) }, icon('dash', '#a89f8b'))); }),
      h('h2', {}, 'New'), h('label', { for: 'dn' }, 'Name'), n, h('label', { for: 'dd' }, 'Date'), dt, h('br'), h('br'), h('button', { class: 'btn go', onclick: () => { if (!n.value.trim() || !C.isDate(dt.value)) { toast('It needs a name and a date.'); return; } put({ deadlines: [...st.deadlines, { id: id(), name: n.value.trim(), date: dt.value, done: false }] }); } }, 'Add'))];
  }

  /* ---------- focus: keeps the end time, so it is right even after the phone sleeps ---------- */
  let loop;
  function focusDone() { const st = set(); if (!st.focusEnd || st.focusEnd > Date.now()) return; const m = st.focusMin || 25; const d = today(); DB.saveSettings({ focusEnd: null }); chime([523, 659, 784], st.sound); edit(d, (x) => { x.focus = (x.focus || 0) + m; }).then(() => toast(`${m} minutes of focus. +${m >= 50 ? 20 : 10} XP`)); }
  function vFocus() {
    const st = set(); clearInterval(loop); if (st.focusEnd > Date.now()) {
      const t = h('div', { class: 'clock', role: 'timer' }); const f = () => { const x = Math.max(0, Math.ceil((set().focusEnd - Date.now()) / 1000)); t.textContent = `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`; if (!x) { clearInterval(loop); focusDone(); } else if (!t.isConnected && loop && f.once) clearInterval(loop); f.once = true; }; f(); loop = setInterval(f, 1000);
      return [bar('Focus', ''), h('div', { class: 'cover' }, h('div', {}, st.focusOn && h('p', {}, st.focusOn), t, h('p', {}, 'Phone face down. One thing only.'))), h('div', { class: 'wrap' }, h('button', { class: 'btn quiet', onclick: () => put({ focusEnd: null }) }, 'Stop'))];
    }
    const w = h('input', { type: 'text', id: 'fo', maxlength: 80 }); const go2 = (m) => { chime([660, 880], st.sound); put({ focusEnd: Date.now() + m * 60000, focusMin: m, focusOn: w.value.trim() }); };
    return [bar('Focus', ''), pad(h('label', { for: 'fo' }, 'What is the one thing?'), w, h('br'), h('br'), h('button', { class: 'btn go', onclick: () => go2(25) }, '25 minutes'), h('button', { class: 'btn', onclick: () => go2(50) }, '50 minutes'), h('p', { class: 'mt' }, 'The sound plays only while the app is open. If you close it, the minutes still count when you come back.'))];
  }

  /* ---------- Quran and fasts ---------- */
  function vQuran() {
    const st = set(); const q = st.quran; const days = Object.values(state.days).filter((r) => r.quran > 0).length; const e = h('input', { type: 'date', id: 'qe', value: q.end || '' }); const pg = h('input', { type: 'text', inputmode: 'numeric', id: 'qp', value: q.page || 0 });
    return [bar('Quran', ''), pad(h('div', { class: 'big gr' }, days), h('p', {}, 'days with the Quran. This number never goes down.'), h('h2', {}, 'Daily goal'), seg([1, 2, 4, 10, 20].map((n) => [n, n]), q.goal, (n) => put({ quran: { ...q, goal: n } })), h('p', { class: 'mt' }, 'Pages each day. One is enough.'),
      h('h2', {}, 'Khatma plan'), h('p', {}, q.end && q.end >= today() ? `Page ${q.page} of 604. Today's share is ${quranDay(today()).goal} pages.` : 'Choose a day to finish, and the app shows a share for each day.'), h('label', { for: 'qp' }, 'I am on page'), pg, h('label', { for: 'qe' }, 'Finish on'), e, h('br'), h('br'), h('button', { class: 'btn go', onclick: () => { const p = Math.round(Number(pg.value)); if (!(p >= 0 && p <= 604)) { toast('The page is between 0 and 604.'); return; } if (e.value && e.value < today()) { toast('Choose a day that is not in the past.'); return; } put({ quran: { ...q, page: p, end: e.value || null } }).then(() => toast('Saved')); } }, 'Save'))];
  }

  /* ---------- badges, boss, brain ---------- */
  function vBadges() { const b = badges(state, today()); return [bar(`Badges: ${b.filter((x) => x.on).length} of ${b.length}`, 'road'), pad(h('div', { class: 'bdg' }, b.map((x) => h('div', { class: x.on ? 'on' : '' }, h('b', {}, x.name), h('small', {}, x.text), !x.on && h('small', {}, `${Math.floor(x.have)} of ${x.need}`)))))]; }
  function newBadge() { if (!on('badges')) return; const got = badges(state, today()).filter((x) => x.on).map((x) => x.name); const fresh = got.filter((x) => !set().seen.includes(x)); if (fresh.length) { DB.saveSettings({ seen: [...set().seen, ...fresh] }); setTimeout(() => toast(`New badge: ${fresh.join(', ')}`), 3400); } }
  function vBrain() {
    const st = set(); const pk = st.peaks || []; const b = brain(state, today(), weekStart); const max = Math.max(1, ...b.W.map((w) => w.load)); const LT = { go: ['Ready to talk about it', 'gr'], wait: ['Not enough data yet', ''], stay: [pk[0] ? `Stay at ${pk[0]} km for now` : 'Stay with the plan for now', 'gd'] };
    const light = (t, k, rows) => [h('h2', {}, t), h('div', { class: `light ${LT[k][1]}` }, h('i', {}), h('b', {}, LT[k][0])), rows.map(([n, v, u]) => h('div', { class: 'cond' }, h('i', { class: v }, v === 'yes' ? icon('tick', '#0E0E0E', 16) : ''), h('span', {}, n), h('small', {}, u)))];
    const due = st.gates.filter((g) => g.date <= today() && st.passed[g.date] === undefined);
    return [bar('Training brain', 'road'), pad(due.map((g) => h('div', { class: 'note' }, h('b', {}, 'Did you pass this test?'), h('p', {}, g.title), h('div', { class: 'duo' }, h('button', { class: 'btn go', onclick: () => put({ passed: { ...st.passed, [g.date]: true } }) }, 'Yes'), h('button', { class: 'btn quiet', onclick: () => put({ passed: { ...st.passed, [g.date]: false } }) }, 'Not yet')))),
      b.bad ? h('div', { class: 'note stop' }, h('b', {}, `Pain over 3, ${b.bad} time${b.bad > 1 ? 's' : ''} in 8 weeks`), h('p', {}, 'Tell your coach. If it stays, see a doctor. Chest pain or dizziness: stop and see a doctor, do not change the plan.')) : null,
      b.next ? h('div', { class: 'note stop' }, h('b', {}, `${b.next.km} km is a jump`), h('p', {}, `Your longest run in the last 30 days is ${b.recent} km. ${b.next.title} is on ${C.fmtDate(b.next.d, { weekday: 'long', day: 'numeric', month: 'short' })}. Go very easy, and ask your coach if you missed long runs.`)) : null,
      h('h2', {}, 'Load: minutes x effort'), h('div', { class: 'loads', role: 'img', 'aria-label': `This week ${b.now.load}` }, b.W.map((w, i) => h('div', {}, h('small', {}, w.load), s('svg', { viewBox: '0 0 40 100', preserveAspectRatio: 'none', height: 90 }, s('rect', { x: 0, width: 40, y: 100 - w.load / max * 100, height: w.load / max * 100, fill: i === 4 ? '#C9A957' : '#4a453a' })), h('small', {}, i === 4 ? 'now' : C.fmtDate(w.from, { day: 'numeric', month: 'short' }))))),
      b.jump ? h('p', {}, `This week is ${b.jump}% above your 4-week average. Keep the rest of it easy.`) : h('p', {}, b.avg ? `Your average is ${Math.round(b.avg)}.` : 'The comparison starts after two weeks.'), h('div', { class: 'stat' }, h('span', {}, 'Longest run in 30 days'), h('b', {}, `${b.recent} km`)),
      st.gates.length ? [light(pk[1] ? `Up to ${pk[1]} km a week` : 'A bigger week: step 1', b.lightA, b.base), light(pk[2] ? `Up to ${pk[2]} km a week` : 'A bigger week: step 2', b.lightB, b.top)] : null, h('p', { class: 'mt' }, 'Not a promise that a jump is safe.'))];
  }
  function roadExtra() { const w = weekOf(state, today()); const b = on('boss') && boss(state, today()); return [w && h('p', {}, `Week ${w.n}, ${w.phase}. Plan: ${w.km} km, longest ${w.longest} km.`), b && h('div', { class: `boss${b.beaten ? ' won' : ''}` }, h('span', {}, h('b', {}, b.boss), h('small', {}, b.beaten ? 'Beaten this week' : `Boss of the week. ${b.left} more to beat it.`)), bars(b)), on('brain') && row('Training brain', 'Load and the light for a bigger week', () => go('brain')), on('badges') && row('Badges', `${badges(state, today()).filter((x) => x.on).length} found`, () => go('badges')), set().box.length || on('missions') ? row('Race box', `${set().box.length} letter${set().box.length === 1 ? '' : 's'} locked inside`, () => go('box')) : null, on('kit') && row('Race kit', `${set().kit.filter((k) => set().kitDone[k]).length} of ${set().kit.length} ready`, () => go('kit')), on('shoes') && row('Shoes', set().shoes.map((x) => `${x.name} ${shoeKm(x)} km`).join(', ') || 'Add your pair', () => go('shoes'))]; }
  function vBox() { const st = set(); const open = st.race_date && today() >= st.race_date; const b = [...st.box].sort((x, y) => (x.d < y.d ? -1 : 1)); return [bar('Race box', 'road'), pad(h('div', { class: 'big' }, b.length), h('p', {}, open ? 'Your letters are open. Read them when it gets dark.' : `letter${b.length === 1 ? '' : 's'} for you. They open on ${st.race_date ? C.fmtDate(st.race_date) : 'race day'}.`), b.map((x) => (open ? h('div', { class: 'note' }, h('small', {}, C.fmtDate(x.d)), h('b', {}, x.title), h('p', {}, x.text)) : h('div', { class: 'stat' }, h('span', {}, x.title), h('small', {}, `Locked ${C.fmtDate(x.d, { day: 'numeric', month: 'short' })}`)))))]; }
  function vKit() { const st = set(); const n = h('input', { type: 'text', 'aria-label': 'New thing for the kit', placeholder: 'Add a thing', maxlength: 80 }); return [bar('Race kit', 'road'), pad(st.kit.map((k) => h('div', { class: 'row' }, h('button', { class: `item${st.kitDone[k] ? ' done' : ''}`, role: 'checkbox', 'aria-checked': String(!!st.kitDone[k]), onclick: () => { bing(); put({ kitDone: { ...st.kitDone, [k]: !st.kitDone[k] } }); } }, tickBox(st.kitDone[k]), h('span', {}, h('b', {}, k))), h('button', { class: 'end', 'aria-label': `Remove ${k}`, onclick: () => put({ kit: st.kit.filter((x) => x !== k) }) }, icon('dash', '#a89f8b')))), h('br'), h('div', { class: 'addl' }, n, h('button', { class: 'plus', 'aria-label': 'Add', onclick: () => { const v = n.value.trim(); if (v && !st.kit.includes(v)) put({ kit: [...st.kit, v] }); } }, '+')), h('p', {}, 'Tick it only when you used it in a long run. Nothing new on race day.'))]; }
  const shoeKm = (x) => Math.round((x.km || 0) + Object.values(state.days).flatMap((r) => r.logs).filter((l) => l.shoe === x.id && C.isRun(l) && l.status !== 'not').reduce((a, l) => a + (l.km || 0), 0));
  function vShoes() { const st = set(); const n = h('input', { type: 'text', id: 'sn', maxlength: 40 }); const k = h('input', { type: 'text', inputmode: 'numeric', id: 'sk' }); return [bar('Shoes', 'road'), pad(st.shoes.map((x) => h('div', { class: 'row' }, h('span', { class: 'go nt' }, h('span', {}, h('b', {}, x.name), h('small', {}, `${shoeKm(x)} km`))), h('button', { class: 'end', 'aria-label': `Remove ${x.name}`, onclick: () => ask('Remove these shoes?', x.name, 'Remove', () => put({ shoes: set().shoes.filter((q) => q.id !== x.id) })) }, icon('dash', '#a89f8b')))), h('h2', {}, 'New pair'), h('label', { for: 'sn' }, 'Name'), n, h('label', { for: 'sk' }, 'Km already on them'), k, h('br'), h('br'), h('button', { class: 'btn go', onclick: () => { if (!n.value.trim()) { n.focus(); return; } put({ shoes: [...st.shoes, { id: id(), name: n.value.trim(), km: Number(k.value) || 0 }] }); } }, 'Add'), h('p', { class: 'mt' }, 'Choose the pair after each run.'))]; }

  /* ---------- weekly review ---------- */
  function vReview() {
    const st = set(); const wk = weekStart(today()); const v = { ...(st.reviews[wk] || {}) }; const F = [['well', 'What went well?'], ['block', 'What got in the way?'], ['change', 'One thing to change'], ['food', 'Stomach and food: any problem?'], ['note', 'A note for my coach']]; const box = h('div');
    const draw = () => box.replaceChildren(seg([['full', 'Full'], ['busy', 'Busy'], ['minimum', 'Minimum']], v.next, (x) => { v.next = x; draw(); })); draw();
    return [bar('Weekly review', ''), pad(h('p', {}, `Week from ${C.fmtDate(wk, { day: 'numeric', month: 'long' })}`), F.map(([k, l]) => [h('label', { for: `r${k}` }, l), h('input', { id: `r${k}`, type: 'text', maxlength: 400, value: v[k] || '', oninput: (e) => { v[k] = e.target.value; } })]), h('label', {}, 'Next week will be'), box, h('br'), h('button', { class: 'btn go', onclick: () => put({ reviews: { ...st.reviews, [wk]: v } }).then(() => { go('reports'); toast('It is in your coach report'); }) }, 'Save and see the report'), h('h2', {}, 'My review day'), h('div', { class: 'ten kinds' }, [['Fri', 5], ['Sat', 6], ['Sun', 0], ['Mon', 1], ['Tue', 2], ['Wed', 3], ['Thu', 4]].map(([n, x]) => h('button', { class: st.reviewDay === x ? 'on' : '', onclick: () => { DB.saveSettings({ reviewDay: x }).then(() => toast(`Review day: ${n}`)); } }, n))))];
  }

  /* ---------- build my app ---------- */
  function vBuild() {
    const st = set(); const G = ['Game', 'Mind', 'Body', 'Life', 'Faith']; const flip = (k) => { bing(); const f = on(k) ? st.features.filter((x) => x !== k) : [...st.features, k]; put({ features: f, ...(k === 'junk' && !st.junkFrom ? { junkFrom: today() } : {}), ...(k === 'ramadan' && on(k) ? { fasting: false } : {}) }); };
    return [bar('Build my app', 'more'), pad(h('p', {}, `${st.features.length} on.`), G.map((g) => [h('h2', {}, g), g === 'Faith' && h('p', {}, h('small', {}, 'No points here, ever.')), FEATURES.filter((f) => f[3] === g).map(([k, n, t]) => [h('button', { class: 'sw', role: 'switch', 'aria-checked': String(on(k)), onclick: () => flip(k) }, h('span', {}, h('b', {}, n), h('small', {}, t)), h('i', { class: on(k) ? 'on' : '' })),
      k === 'ramadan' && on(k) && h('button', { class: `btn${st.fasting ? '' : ' go'}`, onclick: () => put({ fasting: !st.fasting }) }, st.fasting ? 'Ramadan is over' : 'Ramadan starts now'),
      k === 'makeup' && on(k) && h('div', { class: 'stepper' }, h('span', { class: 'pv' }, 'Days to make up'), h('button', { 'aria-label': 'One less', onclick: () => put({ makeup: Math.max(0, st.makeup - 1) }) }, '−'), h('span', { class: 'pv' }, st.makeup), h('button', { 'aria-label': 'One more', onclick: () => put({ makeup: st.makeup + 1 }) }, '+'))])]))];
  }
  function vTimes() {
    const st = set(); const u = { ...st.usual };
    return [bar('My training times', 'more'), pad(h('p', {}, 'Wins over the time in the plan. Empty means the plan decides.'), [['Friday', 5], ['Saturday', 6], ['Sunday', 0], ['Monday', 1], ['Tuesday', 2], ['Wednesday', 3], ['Thursday', 4]].map(([n, k]) => [h('label', { for: `u${k}` }, n), h('input', { id: `u${k}`, type: 'time', value: u[k] || '', oninput: (e) => { u[k] = e.target.value; } })]), h('br'), h('br'), h('button', { class: 'btn go', onclick: () => put({ usual: u }).then(() => { go('more'); toast('Saved'); }) }, 'Save'))];
  }
  return { mission, top, mid, end, suggest, readPages, newBadge, focusDone, roadExtra, views: { editor: vEditor, page: vPage, videos: vVideos, deadlines: vDeadlines, focus: vFocus, quran: vQuran, badges: vBadges, brain: vBrain, box: vBox, kit: vKit, shoes: vShoes, review: vReview, build: vBuild, times: vTimes } };
}
