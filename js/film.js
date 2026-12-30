// What to film each day. Only the editor decides this. The app writes the question to him and reads his answer.
import { addDays, diffDays, fmtDate, isDate, isRest, status, weekday } from './core.js';
import { sessionsOf } from './reports.js';

export const filmOf = (state, d) => state.films[d] || null;

export const WHEN = ['Morning', 'Before', 'During', 'After', 'Evening', 'Any time'];
const str = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');
export function parseFilm(raw) {
  const errors = []; const film = {}; const days = Array.isArray(raw.days) ? raw.days : [];
  if (!days.length) errors.push('This film list has no days.'); if (days.length > 400) errors.push('This film list has more than 400 days.');
  days.slice(0, 400).forEach((x, i) => {
    if (!x || !isDate(x.date)) { errors.push(`Day ${i + 1}: the date is missing or wrong${str(x?.date) ? ` (${str(x.date).slice(0, 20)})` : ''}. It must look like 2027-01-01.`); return; }
    const name = fmtDate(x.date); const no = (t) => errors.push(`${name}: ${t}`);
    if (film[x.date]) { no('this day is there two times.'); return; }
    const S = Array.isArray(x.shots) ? x.shots : []; const Q = Array.isArray(x.questions) ? x.questions : [];
    if (S.length < 1 || S.length > 10) no(`it has ${S.length} shots. It must have 1 to 10.`);
    if (Q.length < 1 || Q.length > 6) no(`it has ${Q.length} questions. It must have 1 to 6.`);
    const shots = S.map((q, k) => { const r = { what: str(q?.what), how: str(q?.how), when: str(q?.when) }; if (!r.what) no(`shot ${k + 1} does not say what to film.`); if (!WHEN.includes(r.when)) no(`shot ${k + 1} has a wrong "when"${r.when ? ` (${r.when.slice(0, 20)})` : ''}. Use: ${WHEN.join(', ')}.`); return r; });
    const questions = Q.map((q, k) => { const t = str(q); if (!t) no(`question ${k + 1} is empty.`); return t; });
    if (new Set(shots.map((q) => q.what)).size < shots.length) no('two shots have the same text.');
    if (!str(x.title)) no('it has no title.'); if (JSON.stringify(x).length > 20000) no('the text is too long.');
    film[x.date] = { title: str(x.title), story: str(x.story), shots, questions };
  });
  return { errors, film };
}
export const filmCounts = (film) => { const f = Object.values(film); return { days: f.length, shots: f.reduce((a, x) => a + x.shots.length, 0), questions: f.reduce((a, x) => a + x.questions.length, 0) }; };

/* ---------- reading the editor's text ---------- */
export function story(text) {
  const out = {}; const parts = String(text || '').split(/\b(WHY|EPISODE|TIME|IF YOU MISS IT|TONIGHT):\s*/); if (parts[0].trim()) out.text = parts[0].trim();
  for (let i = 1; i < parts.length; i += 2) out[parts[i]] = parts[i + 1].trim(); return out;
}
export const isMust = (s) => /^MUST:/.test(s.what);
export const bare = (s) => s.what.replace(/^MUST:\s*/, '');
export const minutesOf = (f) => (story(f.story).TIME || '').split('. ')[0].replace(/\.$/, '');
export function question(q) { const m = q.match(/^(Before training|After training|Evening|Any time):\s*/); return { group: m ? { 'Before training': 'Before', 'After training': 'After' }[m[1]] || m[1] : 'Any time', text: m ? q.slice(m[0].length) : q }; }
export function episode(f) { const t = story(f?.story).EPISODE || ''; const m = t.match(/Episode (\d+)(?:, "([^"]+)")?/i); return m ? { n: +m[1], name: m[2] || '' } : null; }
// The name of a shot in a few words, for one quiet line.
export function brief(s) { const t = bare(s).split(/[.:,;]/)[0].trim(); const x = /^The (First Frame|face|wall|door|chair)$/.test(t) ? t[0].toLowerCase() + t.slice(1) : t; return x.length > 46 ? `${x.slice(0, 44).replace(/\s\S*$/, '')}...` : x; }
export const FRAMES = [['The First Frame', /The First Frame/], ['The face', /\bThe face\b/], ['The wall', /\bthe wall\b/i], ['The door', /\bThe door\b/], ['The chair', /\bThe chair\b/]];
export const framesOf = (s) => FRAMES.filter(([n, r]) => r.test(n === 'The chair' ? `${s.what} ${s.how}` : s.what) && !(n === 'The wall' && /legs|rest at/i.test(s.what))).map(([n]) => n);

/* ---------- the film week is always Friday to Thursday ---------- */
export const friday = (d) => addDays(d, -((weekday(d) + 2) % 7));
export const ticked = (rec, t) => (rec?.film || []).includes(t);
export const trainingOf = (state, d) => { const { list } = sessionsOf(state.plans[d], state.days[d]); const tr = list.filter((x) => !isRest(x)); if (!tr.length) return state.plans[d] ? 'rest' : '?'; if (tr.some((x) => x.log && x.log.status !== 'not')) return 'done'; return tr.some((x) => x.log) ? 'not' : '?'; };
export const minDay = (rec) => rec?.mode === 'min' || status(rec) === 'min';
export function missingMust(state, today, only) {
  const out = []; for (let d = only || friday(today); only ? d === only : d < today; d = addDays(d, 1)) {
    const f = state.films[d]; const rec = state.days[d]; if (!f || minDay(rec)) continue; const miss = trainingOf(state, d) === 'not';
    for (const s of f.shots) if (isMust(s) && !ticked(rec, s.what) && !(rec?.mustSkip || []).includes(s.what) && !(miss && ['Before', 'During', 'After'].includes(s.when))) out.push({ d, s });
  } return out;
}

/* ---------- the week for the editor. What the app does not know is "?", never a guess. ---------- */
const hours = (m) => `${m >= 60 ? `${Math.floor(m / 60)} h ` : ''}${m % 60 || m < 60 ? `${m % 60} min` : ''}`.trim();
export function weekNumbers(state, fri) {
  let km = 0; let longest = 0; let min = 0; let planned = 0; let done = 0; let noKm = false; let noMin = false; let any = false;
  for (let i = 0; i < 7; i++) { const d = addDays(fri, i); const { list, orphans } = sessionsOf(state.plans[d], state.days[d]); if (state.plans[d]) any = true;
    for (const x of [...list, ...orphans.map((l) => ({ ...l, id: 'x', log: l }))]) { if (isRest(x)) continue; if (!x.id) planned++; const l = x.log; if (!l || l.status === 'not') continue; if (!x.id) done++; if (l.minutes) min += l.minutes; else noMin = true; if ((l.kind || x.kind) === 'run') { if (l.km) { km += l.km; longest = Math.max(longest, l.km); } else noKm = true; } } }
  return { km: noKm ? '?' : `${Math.round(km * 10) / 10}`, longest: noKm ? '?' : `${longest}`, sessions: any ? `${done} of ${planned}` : '?', time: noMin ? '?' : hours(min) };
}
export function weekReport(state, fri, today, safe) {
  const st = state.settings; const n = weekNumbers(state, fri); const o = st.weekly?.[fri] || {}; const sh = (d) => fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' }).replace('Sept', 'Sep');
  const num = st.start ? Math.floor(diffDays(friday(st.start), fri) / 7) + 1 : 0; const names = (l) => l.map(({ s, i }) => (safe(brief(s)) ? brief(s) : `shot ${i + 1}`)).join(', ');
  const out = [`WEEK ${Math.max(0, num)}: ${sh(fri)} to ${sh(addDays(fri, 6))}`, `Running: ${o.km || n.km} km done | longest run: ${o.longest || n.longest} km | sessions: ${n.sessions} | all sports: ${o.time || n.time}`];
  for (let i = 0; i < 7; i++) {
    const d = addDays(fri, i); const day = fmtDate(d, { weekday: 'short' }); if (d > today) { out.push(`${day} | not yet`); continue; } const f = state.films[d]; const r = state.days[d]; const t = trainingOf(state, d);
    const T = { rest: 'rest', done: 'training done', not: 'training not done', '?': 'training ?' }[t]; if (!f) { out.push(`${day} | ${T} | no film list`); continue; }
    if (t === 'not' && r?.missShot) { out.push(`${day} | ${T} | film: missed-day shot done`); continue; }
    const left = f.shots.map((s, k) => ({ s, i: k })).filter(({ s }) => !ticked(r, s.what)); out.push(`${day} | ${T} | film ${f.shots.length - left.length} of ${f.shots.length}${left.length && !minDay(r) ? ` | missing: ${names(left)}` : ''}`);
  }
  const must = []; for (let i = 0; i < 7; i++) { const d = addDays(fri, i); if (d <= today) for (const m of missingMust(state, today, d)) must.push({ s: m.s, i: state.films[d].shots.indexOf(m.s) }); }
  out.push(`MUST shots missing: ${must.length ? names(must) : 'none'}`, `Best moment of the week: ${o.best || ''}`, `Something that changed: ${o.changed || ''}`); return out.join('\n');
}
export function checkYear(state) {
  const all = Object.keys(state.plans).concat(Object.keys(state.films)).sort(); if (!all.length) return { days: 0, bad: [] }; const from = state.settings.start && state.settings.start > all[0] ? state.settings.start : all[0]; const to = all.at(-1); const bad = []; let days = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) { days++; const p = state.plans[d]; const m = [!p?.training?.length && 'training or rest', !p?.meals?.length && 'food', !state.films[d] && 'film'].filter(Boolean); if (m.length) bad.push({ d, m }); } return { days, bad, from, to };
}

// The prompt for the editor. Built on the phone from the plan. No food, health, private notes or letters go in.
export function editorPrompt(state, from, n = 28) {
  const st = state.settings; const sh = (d) => fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); const num = (d) => (st.start ? diffDays(st.start, d) + 1 : 0); const race = st.race_name || 'the race';
  const big = [...st.finish_lines, ...(st.race_date && !st.finish_lines.some((f) => f.date === st.race_date) ? [{ date: st.race_date, title: race }] : [])];
  const line = (d) => { const p = state.plans[d]; if (!p) return null; const t = p.training.map((s) => (isRest(s) ? 'Rest day' : `${s.title}${s.km ? ` ${s.km} km` : ''}${s.minutes ? `, about ${s.minutes} min` : ''}${s.time && /^\d/.test(s.time) ? ` at ${s.time}` : ''}`)).join(' + ') || 'No training'; const f = big.filter((x) => x.date === d).map((x) => ` ** BIG DAY: ${x.title}`).join(''); const m = p.mission?.type === 'Film' ? ` | film mission from the app: "${p.mission.title}": ${p.mission.text}` : ''; return `${d} ${fmtDate(d, { weekday: 'short' })} | Day ${num(d)} | ${t}${f}${m}`; };
  const days = Array.from({ length: n }, (_, i) => line(addDays(from, i))).filter(Boolean); const to = addDays(from, n - 1);
  return `You are my editor and the director of my documentary series${st.brand ? ` for my YouTube channel ${st.brand}` : ''}.

YOUR JOB
My coach decided my training. My nutritionist decided my food. You decide what I film.
Every decision about the film is yours: the story, the style, the episodes, the shots, the questions I answer on camera, and which days need a lot of filming, a little, or nothing. Do not give me options. Decide, like a professional director, and tell me exactly what to do each day.
Your answer goes into my phone app. Every morning the app shows me what you decided for that day, and I just do it.

WHO I AM IN THIS STORY
I am training from ${st.start ? sh(st.start) : 'day 1'} to ${race}${st.race_date ? ` on ${sh(st.race_date)}` : ''}. I am not a professional runner. Normal life continues: studies, work, family. Most days I film alone, with my phone. My goal is about ${st.videoGoal} videos each week. If you think another number is better, decide it and tell me why.
I want a real, professional documentary, not a daily gym vlog.

BIG DAYS
${big.map((f) => `- ${sh(f.date)}: ${f.title}`).join('\n') || '- none yet'}
${st.weeks.length ? `\nTHE YEAR, WEEK BY WEEK\n${st.weeks.map((w) => `- Week ${w.n}, from ${w.start}: ${w.phase}${w.type && w.type !== w.phase.toLowerCase() ? `, ${w.type}` : ''}, ${w.km} km, longest ${w.longest} km`).join('\n')}\n` : ''}
MY REAL PLAN, DAY BY DAY, FROM ${from} TO ${to}
${days.join('\n') || 'No plan for these days yet.'}

HOW WE WORK
Step 1. Questions. If you already know my channel, my style and my old videos, use that. Ask me only what you really need to decide: 5 questions at most, one at a time.
Step 2. The film. On one page, decide:
- the one big question that keeps people watching until the last episode
- the parts of the story, and where each part starts and ends in my plan
- the people in it, and what each one adds
- the shots and questions that come back during the year, and why
- the look and the sound
- the list of episodes: working title, which days are inside, the first 10 seconds, and how it ends
Wait for my "yes" on this page.
Step 3. The daily list. Write what I film for EVERY day above, in the format below. Send 2 weeks in each message and wait for me to say "next". Do not skip a day. If you decide a day has no filming, say it in "story" and give one very small shot and one question, so the app has something to show.
Step 4. Each week I send you a report of what I really filmed. Then you change the next days if the story changed. Send only the days that change.

EVERY DAY MUST BE CLEAR ENOUGH TO DO WITHOUT ASKING YOU
- For each shot: what to film, where to put the phone, how far, how many seconds, wide or close, sideways or upright, and when.
- For each question: a question I can answer from what happened on THAT day. Open and honest, never yes or no. Say if I answer before or after training.
- Big days: what to film before, during and after, and what to give to someone else to film.
- Bad days are part of the film. In "story", tell me what to film if I miss the training.
- Some Fridays have a small "film mission" from the app. Your list replaces it. Use the idea or forget it, you decide.
- Tell me the total time in "story". I must still train, study and sleep.

THE ONLY THINGS YOU CANNOT CHANGE
- My training and my food.
- Safety: I do not film while I ride. No phone in my hand near cars. If I feel ill, I stop filming.
- Respect: I ask before I film a person. I ask the pool before I film there. My prayers are not content.
- Medicine, weight and illness stay private.
- Simple English, short sentences.

THE FORMAT FOR STEP 3
One complete JSON block in each message, nothing cut:
{
  "format": 1,
  "film_plan": true,
  "days": [
    {
      "date": "${from}",
      "title": "short name of the day",
      "story": "why we need this, which episode, total time, and what to film if I miss the training",
      "shots": [
        {"what": "what to film", "how": "where the phone is, how far, how many seconds, wide or close", "when": "Before"}
      ],
      "questions": ["a question I answer on camera"]
    }
  ]
}
"when" is one of: Morning, Before, During, After, Evening, Any time. Every day has 1 to 10 shots and 1 to 6 questions.
"story" uses labels: WHY: ... EPISODE: Episode 1, "Name". TIME: 10 minutes. IF YOU MISS IT: ... and on Thursdays TONIGHT: ...
A shot that I cannot miss starts with MUST: and a question starts with Before training:, After training:, Evening: or Any time:

Start now with step 1.`;
}
