# My Day

A small daily app that works with no internet and keeps everything on the phone. No account, no tracking.

Open it in Safari, tap Share, then "Add to Home Screen".

Prayer times: [adhan](https://github.com/batoulapps/adhan-js) (MIT). Fonts: Montserrat, Figtree, Noto Sans Arabic (OFL). Licences are next to the files.

## Features on switches

`More > Build my app`. The list is in `js/features.js`, the screens are in `js/screens.js`.
A whole plan (up to 400 days) can be imported once with `whole_plan: true`; a later week replaces only its own days and keeps their missions.
Personal targets (gates, peaks, missions, kit) come only from the imported file, never from this code.

Tests: `node --test tests/core.test.js`, `node tests/e2e.cjs`, `node tests/features.cjs`, `node tests/film.cjs`, `node tests/layout.cjs`, `node tests/year.cjs`.
