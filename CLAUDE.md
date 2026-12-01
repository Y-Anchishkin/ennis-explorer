# CLAUDE.md: Ennis Explorer

Read this first. It explains what the app is, who it is for, the rules we agreed on, and what to do next.

## What this is
A PWA (installable web app) that helps two **new residents of Ennis, Co. Clare** explore the town and learn English. They are the owner's parents. Their first language is **Ukrainian** and their English is basic. The app is **live**: https://y-anchishkin.github.io/ennis-explorer/ (GitHub Pages).

**Owner:** Zhenya (GitHub: Y-Anchishkin), a QA Lead learning Playwright + TypeScript.

## How to work with the owner
- **Learning comes first.** Explain what you do and why, in simple English. Guide the owner and let him do the steps himself when that teaches something (Git, Playwright commands, reviewing tests). Do things for him when he asks.
- **Plan first.** For any task with several steps, show a short plan and wait for approval. After each big step, give a short summary and say what comes next.
- **Be careful with files.** Before you delete, overwrite or rename an existing file, show what will change and wait for a yes.
- **Be honest.** Challenge his ideas when there is a good reason. If you cannot find a reliable source, say "I don't know".
- **Naming.** New non-code files (notes, reports, test plans) use the format `YYYY-MM-DD-descriptive-name`. At the end of a task, list the files you created or changed.

## Tech
- TypeScript (strict) + Vite + Leaflet (OpenStreetMap tiles) + `vite-plugin-pwa` (Workbox). No framework, plain DOM.
- `src/main.ts`: tabs, screens, the bottom sheet (stories, word pop-ups with a "‹ Back" stack), click handling (one delegated listener).
- `src/map.ts`: map, layers, pins, "Where am I?". Buttons inside Leaflet pop-ups are handled by the same delegated click listener in `main.ts`. Do not add a second listener for them: in v1 a `popupopen` listener did this too, and "Read more" opened the story more than once (bug B5).
- `src/text.ts`: `richText()` escapes HTML and turns `[[word]]` into green `.word` buttons.
- `src/speech.ts`: 🔊 uses the phone's `speechSynthesis` (en-IE / en-GB voice).
- `src/storage.ts`: safe `localStorage` (saved words, layers, text size, Ukrainian hints, welcome seen).
- `src/content/*.json`: **all text and data**. `src/types.ts` holds their TypeScript shapes.
- `scripts/check-content.mjs`: content checks that run before every build.
- `.github/workflows/deploy.yml` ("Test and publish"): on every push and pull request, the `test` job runs `npm ci` → installs Chromium + WebKit → `npm run test:types` → `npm test`, and uploads the HTML report. Only on pushes to `main`, and only when the tests pass, `build` (with `BASE_PATH=/<repo>/`) and `deploy` publish to Pages.
- `playwright.config.ts` and `tests/`: the Playwright Test suite (see "Testing" below).

## Commands
```bash
npm install
npm run dev      # http://localhost:5173
npm run check    # content checks only
npm run build    # content checks + tsc + vite build → dist/
npm run preview  # serve dist/ (needed to test the service worker / offline)

npm test             # full Playwright suite, both phone profiles (builds the app first)
npm run test:smoke   # @smoke tests only
npm run test:types   # type-check the test code (tsc -p tests)
npm run test:v2      # v2 tests with every bug() marker treated as fixed (EXPECT_FIXED=1)
npm run test:report  # open the last HTML report
```
To check a new version on a real phone, run `npm run build && npm run preview -- --host --port 4173` and open the shown network address on the phone (same Wi-Fi).

## Content rules (important; keep them)
1. **Simple English (about A2 level).** Short sentences, one idea per sentence, common words. Each story has `easy` (short) and an optional `more` (longer).
2. **Glossary words:** mark them as `[[word]]` or `[[word|shown form]]`. Every marked word **must** exist in `words.json` with `simple` (an easy English meaning), `uk` (Ukrainian) and an optional `example`. Plural forms go in `forms`.
3. **Every fact needs a source.** Each item has `sources: [{title, url}]` with https links. Do not add facts from memory. If you can't verify something, leave it out, or write "We did not find…".
4. **Dates matter.** Developments have a `status` (`done` | `in-progress` | `planned` | `cancelled`) and a `when`. Information was last checked on **28 Nov 2026** (the De Valera Library sources were replaced and re-checked on 30 Nov 2026, bug B4).
5. **Map pins:** `lat`/`lon` come from OpenStreetMap. Use `"approx": true` when the pin only shows the area (the pin gets a dashed border).
6. **Safety "Good to know" notes. The owner approved this rule:**
   - Only add a note when the **Gardaí, the council or another official body confirmed** the problem.
   - Only use reports from the **last 2–3 years**.
   - Always show the date and the source. Use calm, neutral wording. Never use "dangerous area" labels or red zones.
   - We deliberately **left out** an Elm Park complaint (June 2025, not confirmed by officials) and a Turnpike Road / Dalcassian lane report (2022, too old).
   - Ireland has no official street-level crime data. CSO figures are per Garda station, so the app explains this instead of rating areas.
7. **Ukrainian help** is shown in `titleUk` / `labelUk` and in glossary `uk`. The user can hide it with the УКР button, so the app stays usable in English only.
8. **Accessibility:** tap targets of at least 44–48 px, large text (the Aa button), high contrast, `lang="uk"` on Ukrainian text.

## Known limits
- Offline: stories, words and safety info work fully. The map shows only tiles the user already viewed (the OSM tile policy forbids bulk prefetching; Workbox caches viewed tiles for up to 30 days).
- The pharmacy, defibrillator and shop lists are an OSM snapshot from 28 Nov 2026 and may be incomplete.
- No backend and no accounts. All personal state stays in `localStorage` on the phone.

## Testing (status 1 Dec 2026)

### What is done
1. **Exploratory session** with Playwright MCP at phone size: `docs/2026-11-29-exploratory-test-report.md`. It found bugs B1–B7 and ideas I1–I8. The owner triaged them (see the triage table in that report).
2. **Regression suite** with Playwright Test 1.65 + TypeScript: 135 tests × 2 phone profiles (`android-chromium` = Pixel 7, `iphone-webkit` = iPhone 14). Tests were written with Claude (not with `init-agents`).
3. **v2:** all B1–B7 and I1–I8 are fixed and merged (PR #1, 30 Nov 2026). The owner checked v2 on his iPhone before the merge.
4. **CI gate:** Pages deploys only when the suite passes (see `deploy.yml` above).
5. **Example report** for the owner's job applications: `docs/2026-11-30-test-report.md` (266 passed, 4 skipped) with the full HTML report in `docs/2026-11-30-test-report/`. The repo is part of the owner's portfolio, so keep the README, the reports and the git history clean and accurate.

### How the suite is organised
- `playwright.config.ts`: `webServer` runs `npm run build && npm run preview` on port 4173 (tests use the real build). `serviceWorkers: 'block'` by default.
- `tests/fixtures.ts`: the custom `test`. It stubs OSM tiles, fails a test on any console error or page error (option `allowedConsoleErrors`), and adds the `app` fixture. It also exports `bug(id)` and `recordSpeech(page)`.
- `tests/pages/`: page objects `App` (`app.page.ts`) and `Sheet` (`sheet.component.ts`). Use them instead of raw selectors.
- `tests/data/content.ts`: reads `src/content/*.json`, so data-driven tests follow the content.
- `tests/regression/`: what the app does today. `tests/v2/`: one test per v2 bug or idea. `tests/seed.spec.ts`: the smallest smoke test.
- 4 tests are skipped on WebKit, each with a reason (Safari Tab focus ×2, pin hit-testing, denied geolocation).

### Rules for tests
- **New bug → test first.** Write a failing test and mark it with `bug('Bx')` (an expected failure, so CI stays green). After the fix, remove the marker. `npm run test:v2` shows the real state.
- **Do not change assertions or expected results without the owner's OK.** Fixing a locator is fine. Review every `test.fixme()` / `test.skip()` with him, and always give a reason.
- Run `npm run test:types` and `npm test` before every push. New tests must pass on both projects.

### Testing tips for this app
- Do **not** assert on map tile images (network-dependent). Assert on pins (`.leaflet-marker-icon`), pop-ups and the sheet.
- The same `[data-open]` / `[data-show-map]` buttons can exist in a hidden map pop-up and in a tab. Scope selectors to the tab (e.g. `#tab-history [data-open=…]`).
- Every test gets a fresh context (empty `localStorage`). `app.open(tab)` closes the welcome sheet. `app.seedStorage({...})` starts with saved state and no welcome.
- Pins outside the visible map can't be clicked: use `dispatchEvent('click')`.
- WebKit `speechSynthesis` must be overridden with `Object.defineProperty` on `SpeechSynthesis.prototype` (already done in `recordSpeech`).
- Offline test: build + preview, allow the service worker, wait for `navigator.serviceWorker.controller`, then `context.setOffline(true)` and reload.
- Cannot be automated well: real speech output, the real "Add to Home Screen" flow, real GPS, real iOS Safari. Keep these in `docs/QA-checklist.md`.

### Open items
- The plan's first step was to fix the owner's "minor comments" from his manual testing. It is not recorded whether these were collected: ask him.
- Ideas, not agreed yet: axe-core accessibility scan, visual comparison of the sheet and tabs (not the map), and running the suite on real devices.
