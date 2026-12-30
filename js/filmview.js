// The film card, the friend's list, the week for the editor, the episode page and the photos of the frames.
import * as C from './core.js';
import * as DB from './store.js';
import * as F from './film.js';
import { safeWith } from './show.js';
import { ask, chime, copy, h, hold, icon, sheet, toast } from './ui.js';

const { state } = DB; const set = () => state.settings; const INK = '#0E0E0E';
export function makeFilm({ go, edit, save, bar, today, on, render, swapTo }) {
  const put = (p) => save(DB.saveSettings(p)); const pad = (...k) => h('div', { class: 'pad' }, ...k); const open = new Map(); let still = new Set(); let pop = '';
  const gold = (o, k) => h('i', { class: `gt2${o ? ' on' : ''}${pop === k ? ' pop2' : ''}` }, o && icon('tick', INK, 30));
  const flip = (d, t) => { const was = F.ticked(DB.day(d), t); if (!was) chime([784, 1175], set().tickSound); pop = was ? '' : t; return edit(d, (x) => { const l = x.film || []; x.film = was ? l.filter((q) => q !== t) : [...l, t]; }).then(() => { pop = ''; }); };
  const count = (d, f) => f.shots.filter((x) => F.ticked(DB.day(d), x.what)).length;

  async function takePhoto(name, file) {
    try { const b = await createImageBitmap(file, { imageOrientation: 'from-image' }); const k = Math.min(1, 1000 / Math.max(b.width, b.height)); const c = h('canvas', {}); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); await save(DB.savePhoto(name, c.toDataURL('image/jpeg', 0.72))); toast('Photo saved for next time'); } catch { toast('This photo did not open. Try another one.'); }
  }
  const frame = (name) => {
    const p = state.photos[name]; const f = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: (e) => { const x = e.target.files[0]; e.target.value = ''; if (x) takePhoto(name, x); } }); const pick = () => f.click();
    return h('div', { class: 'fr' }, p ? h('button', { class: 'ph', 'aria-label': `Show the photo: ${name}`, onclick: () => sheet(name, (close) => [h('img', { src: p, alt: name, class: 'phb' }), h('button', { class: 'btn quiet', onclick: () => { close(); pick(); } }, 'Change the photo')]) }, h('img', { src: p, alt: '' }), h('span', {}, h('b', {}, 'Same frame'))) : h('button', { class: 'txt', onclick: pick }, `Save a photo: ${name}`), f);
  };
  function groups(d, f, { must, friend } = {}) {
    const can = d <= today(); const r = DB.day(d); const q = must ? [] : f.questions.map((t) => ({ t, ...F.question(t) }));
    const item = (t, big, small, tag) => h('button', { class: `shot${F.ticked(r, t) ? ' done' : ''}`, role: 'checkbox', 'aria-checked': String(F.ticked(r, t)), disabled: !can, onclick: () => flip(d, t) }, gold(F.ticked(r, t), t), h('span', {}, tag && h('em', {}, tag), h('b', {}, big), small && h('small', {}, small)));
    return F.WHEN.map((w) => { const S = f.shots.filter((x) => x.when === w && (!must || F.isMust(x))); const A = q.filter((x) => x.group === w); return S.length + A.length ? [h('h3', { class: 'wh' }, w), S.map((x) => [item(x.what, F.bare(x), x.how, F.isMust(x) && 'Must'), F.framesOf(x).map((n) => (friend && !state.photos[n] ? null : frame(n)))]), A.length ? [h('p', { class: 'ans' }, 'Answer on camera'), A.map((x) => item(x.t, x.text, F.ticked(r, x.t) ? 'I answered this on camera' : ''))] : null] : null; });
  }
  const NAMES = [['WHY', 'Why'], ['EPISODE', 'Episode'], ['TIME', 'Time'], ['IF YOU MISS IT', 'If you miss it'], ['TONIGHT', 'Tonight']];
  function body(d, f) {
    const s = F.story(f.story); const r = DB.day(d); const miss = F.trainingOf(state, d) === 'not'; const min = F.minDay(r); const lines = h('dl', { class: 'st' }, s.text && h('dd', { class: 'full' }, s.text), NAMES.filter(([k]) => s[k] && !(miss && k === 'IF YOU MISS IT')).map(([k, n]) => [h('dt', {}, n), h('dd', {}, k === 'EPISODE' && F.episode(f) ? h('button', { class: 'lk', onclick: () => go(`episode/${F.friday(d)}`) }, s[k]) : k === 'TONIGHT' ? h('button', { class: 'lk', onclick: () => go('reports/editor') }, s[k]) : s[k])]));
    if (min) { const m = f.shots.some(F.isMust); return [h('p', { class: 'cal2' }, m ? 'A minimum day. Only if you want:' : 'A minimum day. Nothing to film.'), m && groups(d, f, { must: true })]; }
    if (miss) return [h('div', { class: 'missd' }, h('button', { class: `shot${r.missShot ? ' done' : ''}`, role: 'checkbox', 'aria-checked': String(!!r.missShot), onclick: () => { if (!r.missShot) chime([784, 1175], set().tickSound); pop = r.missShot ? '' : 'miss'; edit(d, (x) => { x.missShot = !x.missShot; }).then(() => { pop = ''; }); } }, gold(r.missShot, 'miss'), h('span', {}, h('b', {}, s['IF YOU MISS IT'] || 'Say what happened in one honest sentence.')))), h('details', { ontoggle: (e) => { if (e.target.open) still.add(d); else still.delete(d); }, open: still.has(d) }, h('summary', {}, h('b', {}, 'If you still can')), lines, groups(d, f))];
    return [lines, groups(d, f), h('p', { class: 'mt' }, 'No filming while you ride. No phone in your hand near cars.')];
  }
  function card(d, start) {
    if (!on('film')) return null; const f = state.films[d];
    if (!f) return d === today() && d >= state.settings.start && state.plans[d] ? [h('div', { class: 'sec' }, h('h2', {}, 'Film today')), h('div', { class: 'rows' }, h('div', { class: 'row' }, h('button', { class: 'go nt', onclick: () => go('editor') }, h('span', {}, h('b', {}, 'No film list for today'))), h('span', { class: 'end' }, icon('chev', '#a89f8b'))))] : null;
    const o = open.has(d) ? open.get(d) : !!start; const n = count(d, f); const miss = F.trainingOf(state, d) === 'not';
    return h('section', { class: `film${o ? ' open' : ''}` }, h('button', { class: 'fh', 'aria-expanded': String(o), onclick: () => { open.set(d, !o); render(); } }, icon('cam', '#C9A957', 26), h('span', {}, h('b', {}, f.title), h('small', {}, F.minDay(DB.day(d)) ? 'Only if you want' : miss ? 'One small shot today' : [F.minutesOf(f), `${n} of ${f.shots.length} filmed`].filter(Boolean).join(', '))), icon(o ? 'dash' : 'down', '#a89f8b', 22)),
      o && h('div', { class: 'fb' }, body(d, f), d === set().race_date && h('button', { class: 'btn', onclick: () => give(d) }, 'Give to my friend')));
  }
  const vFilm = (d) => { const f = C.isDate(d) && state.films[d]; return f ? [bar(f.title, `day/${d}`), h('div', { class: 'wrap' }, h('p', { class: 'mt' }, C.fmtDate(d)), card(d, true))] : [bar('Film', 'cal'), pad(h('p', {}, 'No film list for this day.'), h('button', { class: 'btn go', onclick: () => go('editor') }, 'Ask my editor'))]; };

  /* the friend sees this list and nothing else, also after closing the app */
  const give = (d) => sheet('Give to my friend', (close) => [h('p', {}, 'Only this list opens. To come back, hold the title for one second.'), h('br'), h('button', { class: 'btn go', onclick: () => { close(); put({ friend: d }).then(() => scrollTo(0, 0)); } }, 'Open the list'), h('button', { class: 'btn quiet', onclick: close }, 'Not now')]);
  const friendView = (d) => { const f = state.films[d]; return [hold(h('header', { class: 'fhead' }, h('h1', {}, f?.title || 'Film'), h('p', {}, f ? `${count(d, f)} of ${f.shots.length} filmed` : '')), () => put({ friend: null })), h('div', { class: 'wrap film open' }, f && groups(d, f, { friend: true }))]; };

  /* one quiet line about the shots that cannot be missed */
  function must(d) {
    const l = on('film') ? F.missingMust(state, d) : []; if (!l.length) return null; const names = [...new Set(l.map((x) => F.brief(x.s)))];
    return h('button', { class: 'quietl', onclick: () => sheet('Still missing this week', () => { const box = h('div'); const draw = () => { const m = F.missingMust(state, today()); box.replaceChildren(...(m.length ? m.map(({ d: k, s }) => h('div', { class: 'mst' }, h('small', {}, C.fmtDate(k, { weekday: 'long' })), h('b', {}, F.bare(s)), h('p', {}, h('small', {}, s.how)), h('div', { class: 'duo' }, h('button', { class: 'btn', onclick: () => edit(k, (x) => { x.film = [...(x.film || []), s.what]; }).then(draw) }, 'Filmed late'), h('button', { class: 'btn quiet', onclick: () => edit(k, (x) => { x.mustSkip = [...(x.mustSkip || []), s.what]; }).then(draw) }, 'Skip')))) : [h('p', {}, 'Nothing is missing.')])); }; draw(); return box; }) }, `Still missing this week: ${names.slice(0, 3).join(', ')}${names.length > 3 ? ` and ${names.length - 3} more` : ''}.`);
  }

  /* the week for the editor */
  let from = null;
  function report() {
    const cur = F.friday(today()); const fri = from || cur; const pre = h('pre', {}); const n = F.weekNumbers(state, fri); const o = { ...(set().weekly?.[fri] || {}) }; const safe = safeWith(set()); const text = () => F.weekReport(state, fri, today(), safe); let t; const M = Array.from({ length: 7 }, (_, i) => { const r = state.days[C.addDays(fri, i)]; return [...(r?.moments || []), ...(r?.logs || []).filter((l) => l.fb?.best).map((l) => ({ text: l.fb.best }))]; }).flat();
    const keep = () => { clearTimeout(t); set().weekly = { ...set().weekly, [fri]: { ...o } }; pre.textContent = text(); t = setTimeout(() => DB.saveSettings({}).catch(() => toast('Could not save')), 300); };
    const field = (k, l, ph, extra = {}) => h('div', {}, h('label', { for: `w${k}` }, l), h('input', { id: `w${k}`, type: 'text', value: o[k] || '', placeholder: ph, maxlength: 200, autocomplete: 'off', oninput: (e) => { o[k] = e.target.value.replace(/\s+/g, ' ').trim(); keep(); }, ...extra })); pre.textContent = text();
    const move = (k) => { from = C.addDays(fri, k); render(); };
    return [h('div', { class: 'seg' }, h('button', { onclick: () => move(-7) }, 'Week before'), fri < cur && h('button', { onclick: () => move(7) }, 'Next week')), h('div', { class: 'two' }, field('km', 'Running km', n.km, { inputmode: 'decimal' }), field('longest', 'Longest run', n.longest, { inputmode: 'decimal' })), field('time', 'All sports', n.time), field('best', 'Best moment of the week', 'One line'), field('changed', 'Something that changed', 'One line'), M.length > 0 && [h('p', { class: 'mt' }, 'Tap one to use it'), M.map((m) => h('div', { class: 'row' }, h('button', { class: 'go nt', onclick: () => { o.best = m.text.replace(/\s+/g, ' '); keep(); document.getElementById('wbest').value = o.best; } }, m.text)))], h('br'), h('button', { class: 'btn go', onclick: () => copy(text()) }, 'Copy my week for my editor'), pre];
  }

  /* one episode: seven days */
  function vEpisode(x) {
    const all = [...new Set(Object.keys(state.films).map(F.friday))].sort(); if (!all.length) return [bar('Episodes', 'more'), pad(h('p', {}, 'Import the film list first.'))];
    let fri = C.isDate(x) ? F.friday(x) : F.friday(today()); if (!all.includes(fri)) fri = all.find((w) => w > fri) || all.at(-1); const i = all.indexOf(fri); const D = Array.from({ length: 7 }, (_, k) => C.addDays(fri, k)).filter((d) => state.films[d]); const e = F.episode(state.films[D[0]]) || {}; const to = (k) => { if (all[i + k]) { swapTo(`episode/${all[i + k]}`); scrollTo(0, 0); } };
    const sum = D.reduce((a, d) => [a[0] + count(d, state.films[d]), a[1] + state.films[d].shots.length], [0, 0]); let sx; let sy;
    return [bar(`Episode ${e.n || i + 1}`, 'more', h('button', { class: 'ic', 'aria-label': 'Episode before', disabled: !i, onclick: () => to(-1) }, icon('back', i ? '#a89f8b' : '#38342b', 24)), h('button', { class: 'ic', 'aria-label': 'Next episode', disabled: i === all.length - 1, onclick: () => to(1) }, icon('chev', i < all.length - 1 ? '#a89f8b' : '#38342b', 24))),
      h('div', { class: 'pad grow', ontouchstart: (q) => { sx = q.touches[0].clientX; sy = q.touches[0].clientY; }, ontouchend: (q) => { const dx = q.changedTouches[0].clientX - sx; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(q.changedTouches[0].clientY - sy)) to(dx < 0 ? 1 : -1); } }, h('p', { class: 'say' }, e.name || 'No name yet'), h('p', {}, `${i + 1} of ${all.length}. ${sum[0]} of ${sum[1]} shots filmed.`),
        D.map((d) => { const f = state.films[d]; const n = count(d, f); const left = d <= today() ? f.shots.filter((s) => !F.ticked(DB.day(d), s.what)) : []; return h('div', { class: 'row' }, h('button', { class: 'go', onclick: () => go(`film/${d}`) }, h('time', { class: n === f.shots.length ? 'gd' : '' }, C.fmtDate(d, { weekday: 'short' })), h('span', {}, h('b', {}, f.title), h('small', {}, `${n} of ${f.shots.length} filmed${left.length && n ? `. Missing: ${left.slice(0, 2).map(F.brief).join(', ')}${left.length > 2 ? ` and ${left.length - 2} more` : ''}` : ''}`))), h('span', { class: 'end' }, icon('chev', '#a89f8b'))); }))];
  }
  function vCheck() {
    const c = F.checkYear(state); const n = F.filmCounts(state.films); const f = (d) => C.fmtDate(d, { day: 'numeric', month: 'long' });
    return [bar('Check my year', 'more'), pad(!c.days ? h('p', {}, 'There is no plan yet.') : [h('div', { class: 'big' }, c.bad.length ? c.bad.length : c.days), h('p', {}, c.bad.length ? `day${c.bad.length === 1 ? '' : 's'} with something missing, from ${c.days} days.` : `days, ${f(c.from)} to ${f(c.to)}. Every day has training or rest, food and film.`), n.days > 0 && h('p', {}, `Film list: ${n.days} days, ${n.shots} shots, ${n.questions} questions.`), c.bad.map((x) => h('div', { class: 'row' }, h('button', { class: 'go nt', onclick: () => go(`day/${x.d}`) }, h('span', {}, h('b', {}, C.fmtDate(x.d)), h('small', {}, `Missing: ${x.m.join(', ')}`))), h('span', { class: 'end' }, icon('chev', '#a89f8b'))))])];
  }
  return { card, must, report, friendView, views: { film: vFilm, episode: vEpisode, check: vCheck } };
}
