# My Day: rules for every session

A private habit app for one person, installed on an iPhone home screen. Plain HTML, CSS, JS. No server, no build step.

## Working together
- Ask one question at a time, 2 to 4 short options, your pick first. Simple English, short messages.
- Use good defaults and say so in one line. Show a picture or a phone version, don't describe.
- Say honestly what an iPhone can't do, before building. The owner decides what goes in. Protect them from adding too much.
- Ask before putting anything online or making an account.
- Build nothing new until the owner asks, or has used the app on 10 of the last 14 days. (Planned exception, done: the film year, show mode, the week for the editor, change a day.)
- The code is frozen after that. Plans change through the import or "Change this day", on the phone.

## Design rules (do not break)
1. Small first: a day is ticked in under 2 minutes.
2. A minimum day (3 tiny things) keeps the chain exactly like a full day.
3. Two counters: chain, and total days, which never goes down. After a miss: "Welcome back. Day N in total." No guilt.
4. If yesterday was missed, today offers the minimum day first.
5. The day ends when it is closed, or at Fajr. Yesterday can be filled in until Maghrib.
6. Prayer is worship, not a game: no XP, badge, score or streak. A missed prayer never shows as a failure. No religious rulings.
7. Never change the training or food. They come from the coach's file. The app may point out a clash.
8. Not a doctor. Show the coach's stop rules clearly. Pain over 3/10: tell the coach, see a doctor if it stays.
9. One screen, one job.
10. Filming is never a duty: no points, no red, no guilt, never part of the chain. A minimum day shows only MUST shots, "only if you want".
11. Show mode has its own screens (`js/show.js`). Never show a race date, countdown, time, place, prayer, food, health, name or note there. The one red dot on its road is the longest run.
12. Green = done and next prayer. Gold = wins and the road. Red = the one "Next" label only. Red never means failure.

## Privacy
- This code is public. Nothing personal in code, tests, commits or docs: no plan, food, names, dates, health. Invented data only.
- Everything personal comes in through the import, on the phone, and stays there. No analytics, no outside requests (the CSP blocks them).
- `private_note` shows only inside its day. The week for the editor never has health, prayers, food, checklist or notes in it.

## Technical
- `js/core.js` rules, `js/plan.js` import, `js/store.js` IndexedDB, `js/reports.js`, `js/film.js` (film rules and the week text), `js/filmview.js`, `js/show.js`, `js/change.js`, `js/app.js` screens.
- XP and counters are worked out from the days, never stored. An import writes only plan keys.
- Change `V` in `sw.js` with every release, or phones keep the old version.
- Tests: `node --test tests/core.test.js`, `node tests/e2e.cjs`, `node tests/layout.cjs`.

## Next, one at a time, only when asked
Weekly check-in (sleep, mood, weight), morning and evening pages, Ramadan mode, training traffic light, badges and boss goals.

## Liked / stopped using / why
(nothing yet)
