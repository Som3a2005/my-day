import test from 'node:test'; import assert from 'node:assert/strict';
import * as c from '../js/core.js'; import { parsePlan } from '../js/plan.js'; import { coachReport, sessionsOf } from '../js/reports.js'; import * as F from '../js/film.js'; import { safeWith } from '../js/show.js';
const full = (o) => ({ ...c.newDay(), ticks: [true, true, true], ...o }); const min = () => ({ ...c.newDay(), mode: 'min', tiny: [true, true, true] });
const S = '2027-01-01'; const at = (s) => new Date(s);
test('day: 1 am is still yesterday, Fajr opens the new one, closing after midnight too', () => {
  assert.equal(c.livingDay(at('2027-01-02T01:00+02:00')), S);
  assert.equal(c.livingDay(at('2027-01-02T05:17+02:00')), S);
  assert.equal(c.livingDay(at('2027-01-02T05:20+02:00')), '2027-01-02');
  assert.equal(c.livingDay(at('2027-01-02T01:00+02:00'), { [S]: { closed: true } }), '2027-01-02');
  assert.equal(c.livingDay(at('2027-01-01T23:00+02:00'), { [S]: { closed: true } }), S);
});
test('minimum day keeps the chain, a miss does not touch the total', () => {
  const d = { '2027-01-01': full(), '2027-01-02': min(), '2027-01-03': full() };
  assert.equal(c.counters(d, '2027-01-03', S).chain, 3);
  assert.equal(c.counters(d, '2027-01-04', S).chain, 3);
  const m = c.counters(d, '2027-01-05', S); assert.equal(m.chain, 0); assert.equal(m.total, 3); assert.equal(m.missedYesterday, true); assert.equal(m.rescue, 4);
});
test('comeback pays more, prayers pay nothing', () => {
  const d = { '2027-01-01': full(), '2027-01-03': full() };
  assert.equal(c.totalXP(d, S).xp, 125);
  assert.equal(c.dayXP({ ...c.newDay(), prayers: { fajr: 'ontime', isha: 'late' } }), 0);
});
test('journey: day 1 has 313 days left, race day is km 100', () => {
  assert.deepEqual(c.journey(S, S, '2027-11-10'), { day: 1, left: 313, km: 0 }); assert.equal(c.journey('2027-11-10', S, '2027-11-10').km, 100);
});
test('prayers: published Cairo Fajr on 5 dates, and full rows in winter (1 minute allowed)', () => {
  const T = { '2027-01-01': ['05:18', '11:58', '14:47', '17:06', '18:29'], '2026-12-28': ['05:17', '11:57', '14:45', '17:03', '18:26'], '2026-06-22': ['04:08'], '2026-08-31': ['05:01'], '2026-10-18': ['05:32'], '2026-10-25': ['05:36'] };
  for (const [d, row] of Object.entries(T)) { const p = c.prayerTimes(d); row.forEach((t, i) => assert.ok(Math.abs(c.mins(c.clock(p[i].at)) - c.mins(t)) <= 1, `${d} ${p[i].key} ${c.clock(p[i].at)} vs ${t}`)); }
  assert.equal(c.prayerTimes(S)[1].name, "Jumu'ah"); assert.equal(c.prayerTimes('2027-01-02')[1].name, 'Dhuhr');
});
const wk = (over = {}) => ({ format: 1, week_start: S, note: 'n', days: Array.from({ length: 7 }, (_, i) => ({ date: c.addDays(S, i), training: [{ time: '16:00', title: 'Easy run', kind: 'run', minutes: 30 }], meals: [{ time: '09:00', name: 'Breakfast' }], checklist: ['x'] })), ...over });
test('import: good, phone-damaged, partial, broken', () => {
  assert.deepEqual(parsePlan(JSON.stringify(wk())).errors, []);
  assert.deepEqual(parsePlan('Here you go:\n```json\n' + JSON.stringify(wk()).replace(/"/g, '\u201c') + '\n```').errors, []);
  const one = wk(); one.days = [one.days[2]]; assert.match(parsePlan(JSON.stringify(one)).warnings[0], /Only 1 day/);
  for (const bad of ['', 'hello', JSON.stringify(wk()).slice(0, -30), '[1]', '{}', 'null']) assert.ok(parsePlan(bad).errors.length, bad);
  const t = wk(); t.days[0].training[0].time = '4 pm'; assert.match(parsePlan(JSON.stringify(t)).errors[0], /should look like 16:00/);
  const x = wk(); x.days[1].date = S; assert.match(parsePlan(JSON.stringify(x)).errors[0], /twice/);
  const y = wk(); y.days[1].date = '2027-02-30'; assert.ok(parsePlan(JSON.stringify(y)).errors.length);
  const z = wk(); z.days[0] = null; assert.ok(parsePlan(JSON.stringify(z)).errors.length);
});
test("import warns about Jumu'ah, and does not change the time", () => {
  const w = wk(); w.days[0].training[0].time = '11:45'; const p = parsePlan(JSON.stringify(w));
  assert.match(p.warnings.join(), /Jumu'ah/); assert.equal(p.days[S].training[0].time, '11:45'); assert.equal(parsePlan(JSON.stringify(wk())).warnings.length, 0);
});
test('a corrected plan keeps what I logged, or shows it as extra', () => {
  const log = { status: 'done', title: 'Easy run', kind: 'run', time: '16:00', minutes: 30, km: 4, effort: 4, pain: 2, where: 'knee' };
  const r = { ...c.newDay(), logs: [log] };
  const s = sessionsOf({ training: [{ title: 'Swim', kind: 'swim', time: '10:00' }, { title: 'New run', kind: 'run', time: '17:00' }] }, r);
  assert.equal(s.list[0].log, null); assert.equal(s.list[1].log, log);
  assert.equal(sessionsOf({ training: [] }, r).orphans.length, 1);
});
test('the week for the editor: right text, nothing private, unknown is ?', () => {
  const D = (n) => c.addDays(S, n); const run = { title: 'Easy run', kind: 'run', time: '16:00', minutes: 30, status: 'done', km: 3, effort: 7, pain: 4, where: 'KNEE', note: 'HURTS' };
  const f = (a, b) => ({ title: 'T', story: '', shots: [{ what: `MUST: ${a}`, how: '', when: 'Evening' }, { what: b, how: '', when: 'During' }], questions: ['Evening: Q?'] });
  const plans = {}; const films = {}; const days = {}; for (let i = 0; i < 7; i++) { plans[D(i)] = { training: i === 1 ? [{ title: 'Rest', kind: 'rest', minutes: 0, time: '' }] : [{ title: 'Easy run', kind: 'run', minutes: 30, time: '16:00' }], meals: [{ name: 'SOUP' }], private_note: 'SECRET' }; films[D(i)] = f(i === 3 ? 'Your suhoor plate' : 'The wall. Box.', 'A pass'); }
  days[D(0)] = { ...c.newDay(), logs: [run], film: ['MUST: The wall. Box.', 'A pass'] }; days[D(1)] = { ...c.newDay(), film: ['MUST: The wall. Box.'] }; days[D(2)] = { ...c.newDay(), logs: [{ ...run, status: 'not', km: 0 }], missShot: true, film: ['MUST: The wall. Box.'] }; days[D(3)] = { ...c.newDay(), logs: [run] };
  const st = { settings: { start: S, weekly: {} }, plans, films, days }; const t = F.weekReport(st, S, D(3), safeWith({ brand: '' }));
  assert.equal(t, `WEEK 1: Fri 1 Jan to Thu 7 Jan
Running: 6 km done | longest run: 3 km | sessions: 2 of 6 | all sports: 1 h
Fri | training done | film 2 of 2
Sat | rest | film 1 of 2 | missing: A pass
Sun | training not done | film: missed-day shot done
Mon | training done | film 0 of 2 | missing: shot 1, A pass
Tue | not yet
Wed | not yet
Thu | not yet
MUST shots missing: shot 1
Best moment of the week: \nSomething that changed: `);
  assert.doesNotMatch(t, /SECRET|SOUP|KNEE|HURTS|pain|effort|suhoor|16:00/i); days[D(3)].logs[0] = { ...run, km: 0 }; assert.match(F.weekReport(st, S, D(3), () => true), /Running: \? km done \| longest run: \? km/);
});
test('the film week is Friday to Thursday, and labels become lines', () => {
  assert.equal(F.friday('2027-01-01'), '2027-01-01'); assert.equal(F.friday('2027-01-07'), '2027-01-01'); assert.equal(F.friday('2027-01-08'), '2027-01-08');
  assert.deepEqual(F.story('WHY: A. EPISODE: Episode 0, "X". TIME: 3 minutes. IF YOU MISS IT: B: c. TONIGHT: D.'), { WHY: 'A.', EPISODE: 'Episode 0, "X".', TIME: '3 minutes.', 'IF YOU MISS IT': 'B: c.', TONIGHT: 'D.' }); assert.deepEqual(F.story('Only text'), { text: 'Only text' });
  assert.deepEqual(F.question('Before training: Why?'), { group: 'Before', text: 'Why?' }); assert.deepEqual(F.question('Why?'), { group: 'Any time', text: 'Why?' });
});
test('film import says which day is wrong', () => {
  const day = (o) => ({ date: S, title: 'T', story: '', shots: [{ what: 'a', how: '', when: 'Before' }], questions: ['q'], ...o }); const e = (...d) => F.parseFilm({ days: d }).errors.join('|');
  assert.equal(e(day()), ''); assert.match(e(day({ date: '2027-02-30' })), /Day 1.*2027-02-30/); assert.match(e(day(), day()), /two times/); assert.match(e(day({ shots: [] })), /Friday 1 January: it has 0 shots/); assert.match(e(day({ shots: Array.from({ length: 11 }, (_, i) => ({ what: `${i}`, when: 'Before' })) })), /11 shots/); assert.match(e(day({ questions: [] })), /0 questions/); assert.match(e(day({ shots: [{ what: 'a', when: 'Noon' }] })), /wrong "when" \(Noon\)/);
});
test('streak repair: earned after 7 days, used once, and off by default', () => {
  const d = {}; for (let i = 0; i < 10; i++) if (i !== 8) d[c.addDays(S, i)] = full();
  assert.equal(c.counters(d, '2027-01-10', S).chain, 1); const r = c.counters(d, '2027-01-10', S, true); assert.equal(r.chain, 9); assert.equal(r.bank, 0); assert.equal(r.total, 9);
  assert.equal(c.counters({ [S]: full() }, '2027-01-04', S, true).chain, 0);
});
test('exercise names in a plan find the right guide', async () => {
  const { move, plain } = await import('../js/moves.js'); const { recipes } = await import('../js/recipes.js');
  for (const [t, n] of [['Single-leg Romanian deadlift 3 x 8 each side', 'Single-leg Romanian deadlift'], ['Bent-knee calf raise, 12.', 'Bent-knee calf raise'], ['Side plank, 20 s each side.', 'Side plank'], ['Hamstring bridge hold, heels on a chair', 'Hamstring bridge hold'], ['Split squat, 8 each side.', 'Split squat'], ['Row', 'Row'], ['Copenhagen plank 2 x 15 s', 'Copenhagen plank']]) assert.equal(move(t)?.name, n);
  assert.equal(move('10 km, about 80 min.'), null); assert.equal(plain('Row 3 x 8 each side'), '3 rounds of 8 on each side. Rest between them.');
  assert.deepEqual(recipes({ name: 'Rice, baked fish', ingredients: ['Rice', 'Fish'] }).map((x) => x.name), ['Fish in the oven', 'Rice']);
});

test('shopping: amounts add up, cooked becomes raw, nothing gets lost', async () => {
  const S = await import('../js/shop.js'); const one = (t) => S.readFood(t).map((x) => [x.name, x.q === null ? null : Math.round(x.q * 100) / 100]);
  assert.deepEqual(one('1.5 cups cooked rice (prep)'), [['Rice', 135]]); assert.deepEqual(one('Half can tuna in water'), [['Tuna in water', 0.5]]); assert.deepEqual(one('Half a baladi bread'), [['Baladi bread', 0.5]]); assert.deepEqual(one('2 to 3 eggs'), [['Eggs', 3]]); assert.deepEqual(one('300 g potato wedges (oven)'), [['Potatoes', 300]]);
  assert.deepEqual(one('1 medium sweet potato, baked'), [['Sweet potatoes', 1]]); assert.deepEqual(one('1 litre water'), []); assert.deepEqual(one('1 pinch salt and cumin'), [['Salt', 0], ['Spices', 0]]); assert.deepEqual(one('Lettuce and peeled tomato'), [['Lettuce', null], ['Tomatoes', null]]); assert.deepEqual(one('1 cup cooked carrots and zucchini'), [['Carrots', 1], ['Zucchini', 0.75]]); assert.deepEqual(one('4 oven kofta, 200 g lean beef')[0], ['Minced beef', 200]); assert.equal(one('2 dragon scales')[0][0], '2 dragon scales');
  const meals = [{ ingredients: ['3 eggs', '1 cup rice pudding from prep', '200 g chicken breast'] }]; const l = Object.fromEntries(S.shopping([['2027-01-01', meals], ['2027-01-02', meals]], [['2027-01-03', '4 rice puddings']]).flatMap(([, x]) => x).map((x) => [x.name, x.amount]));
  assert.equal(l.Eggs, '6'); assert.equal(l.Milk, '1 litre'); assert.match(JSON.stringify(S.shopping([['2027-01-01', meals]], [['2026-12-31', '2 boxes and 12 boiled eggs']])), /"Eggs"[^}]*"amount":"12"/); assert.equal(l.Rice, '100 g'); assert.equal(l['Chicken breast'], '400 g');
});
test('food of a run moves with the run and keeps its place in the day', () => {
  const m = (time, name) => ({ time, name }); const at = (l, a, b) => c.withRun(l, a, b).map((x) => x && [x.time, x.early, x.late]);
  assert.deepEqual(at([m('02:58', 'Pre-run bite'), m('03:38', 'During the run'), m('07:18', 'Recovery breakfast'), m('13:00', 'Lunch')], '03:38', '03:38'), [['02:58', true, false], ['03:38', true, false], ['07:18', false, false], null]);
  assert.deepEqual(at([m('18:00', 'Pre-run bite'), m('19:43', 'During the run'), m('04:15', 'After the run'), m('20:00', 'Pre-run dinner')], '19:43', '20:43'), [['19:00', false, false], ['20:43', false, false], ['05:15', false, true], null]);
});
test('shopping: food for runs, soups and food from another kitchen', async () => {
  const S = await import('../js/shop.js'); const one = (t) => S.readFood(t).map((x) => [x.name, Math.round(x.q * 100) / 100]);
  assert.deepEqual(one('750 ml sports drink'), [['Sports drink', 750]]); assert.deepEqual(one('2 honey sandwiches (toast bread, 1 tbsp honey each)'), [['Toast bread', 4], ['Honey', 0]]); assert.deepEqual(one('1 green pepper'), [['Bell peppers', 1]]); assert.deepEqual(one('1 pinch black pepper'), [['Spices', 0]]); assert.deepEqual(one('1 cup lentil soup')[0], ['Yellow lentils', 50]); assert.deepEqual(one('1 cup brown lentils, cooked (prep)'), [['Brown lentils', 80]]); assert.deepEqual(one('1 tsp lemon juice'), [['Lemons', 0.15]]); assert.deepEqual(one('Half a baladi bread, toasted'), [['Baladi bread', 0.5]]);
  assert.deepEqual(S.shopping([['2027-01-01', [{ ingredients: ["200 g chicken from mom's pot", '2 cups rice'] }]]]), []);
});
test('meals follow my day: wake, sleep, same distance', () => {
  assert.deepEqual(c.spreadMeals(['10:30', '13:15', '15:30', '18:00', '20:00'], '05:40', '22:00'), ['06:10', '10:10', '13:25', '17:05', '20:00']);
  assert.deepEqual(c.spreadMeals(['09:00', 'iftar', '21:00'], '10:00', '02:00'), ['10:30', 'iftar', '00:00']); assert.deepEqual(c.spreadMeals(['09:00'], '05:00', '22:00'), ['09:00']); assert.deepEqual(c.spreadMeals(['08:00', '13:00', '20:00'], '05:38', '22:00'), ['08:00', '13:00', '20:00']); assert.equal(c.hhmm(-15), '23:45');
});
