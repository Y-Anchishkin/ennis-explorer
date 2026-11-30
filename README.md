# Ennis Explorer

A small phone app (PWA) for exploring **Ennis, Co. Clare**. It's written in simple English, with Ukrainian help for words and titles.

- 🗺️ **Map**: OpenStreetMap + Leaflet (free and open source). Layers: history, changes, help, "good to know" notes, pharmacies, defibrillators, shops.
- 🏛️ **History**: short stories with an "Easy" text and a "Read more" text.
- 🏗️ **Changes**: local developments (finished, planned, stopped), each with a date and sources.
- 🆘 **Safety**: emergency numbers, places that help, and dated, sourced notes.
- 🏠 **New here**: guides for buses, doctors, papers, the library and shopping.
- 📖 **Words**: tap green words to see the meaning in Ukrainian, save them with ⭐, practise with cards, and hear them with 🔊.

The app works offline after the first visit. The map shows only the areas you looked at before.

---

## How to update the information

All the text is in **`src/content/`**. You don't need to touch the code.

| File | What is inside |
|---|---|
| `history.json` | History stories |
| `developments.json` | Local changes (status: `done`, `in-progress`, `planned`, `cancelled`) |
| `safety.json` | Emergency info, help places, "good to know" notes, tips |
| `newcomers.json` | "New here" guides |
| `services.json` | Pharmacies, defibrillators and shops (from OpenStreetMap) |
| `words.json` | Glossary words (English → simple English + Ukrainian) and phrases |

### The easy way: on the GitHub website
1. Open the repository on github.com and go to `src/content/`.
2. Click a file, then click the ✏️ pencil ("Edit this file").
3. Change the text and click **Commit changes**.
4. Wait about 2 minutes. GitHub builds the app again and publishes it (see the **Actions** tab).
5. On the phone, close the app and open it again. It updates by itself.

### Rules for the text
- Mark a word for the glossary like this: `[[word]]`. The word **must** exist in `words.json`. To show a different form, use `[[king|kings]]`.
- Every item needs at least one source (`"sources": [{ "title": "...", "url": "https://..." }]`).
- Map pins use `lat` and `lon`. Add `"approx": true` if the pin shows only the area.
- Keep sentences short. One idea per sentence.

### The safety check (automatic)
Before every build, `scripts/check-content.mjs` checks the content:
- every `[[word]]` exists in the glossary,
- every item has a source with an `https://` link,
- every map pin is inside Ennis,
- every development has a known status.

If something is wrong, the build **stops** and the old version stays online. The error message (in the **Actions** tab) tells you the file and the problem.

---

## Run it on your computer

You need [Node.js](https://nodejs.org) (version 20 or newer).

```bash
npm install        # once
npm run dev        # opens a local preview at http://localhost:5173
npm run check      # only the content check
npm run build      # content check + TypeScript check + final files in dist/
```

## Testing

The app has an automated end-to-end test suite built with [Playwright Test](https://playwright.dev) and TypeScript. It runs on two phone profiles, **Android (Pixel 7, Chromium)** and **iPhone (iPhone 14, WebKit)**, against the real production build, including the service worker.

```bash
npm test             # all tests (builds the app first)
npm run test:smoke   # quick @smoke subset
npm run test:types   # type-check the test code
npm run test:report  # open the last HTML report
npm run test:v2      # run the v2 tests with every bug() marker treated as fixed
```

**Example report:** [Test report, 30 Nov 2026](docs/2026-11-30-test-report.md): 266 passed, 0 failed, 4 skipped on both phone profiles, with the full Playwright HTML report.

### How the suite is organised

| Folder | What is inside |
|---|---|
| `tests/pages/` | **Page objects** (`App`, `Sheet`). Tests use these instead of raw selectors, so a change in the HTML is fixed in one place. |
| `tests/data/content.ts` | Reads the same `src/content/*.json` as the app. |
| `tests/regression/` | What the app does today: map and layers, stories, words, practice, settings, speech, PWA and offline, basic accessibility. |
| `tests/v2/` | Tests for approved bugs and improvements (see `docs/2026-11-29-exploratory-test-report.md`). Each test was written **before** its fix and marked with `bug('B1')` as an expected failure. When the fix landed, Playwright reported "Expected to fail, but passed", and we removed the marker. All v2 bugs are fixed now, so these tests guard against them coming back. |
| `tests/fixtures.ts` | Shared setup (see below). |

### Techniques used
- **Data-driven tests.** One test is generated for every story, development, guide and map layer. Every green word in every story is opened and checked against the glossary. New content is covered automatically.
- **Console guard.** Any JavaScript error or `console.error` on the page fails the test, even when its assertions pass.
- **Network isolation.** OpenStreetMap tiles are stubbed, so tests are fast, stable and work offline. We never assert on map images.
- **Speech recorder.** `speechSynthesis` is replaced with a recorder, so tests check what would be read aloud (text, language, speed) without audio.
- **Real offline test.** It waits for the service worker, goes offline, reloads, and checks that stories, words and safety info still work.
- **Real tap-area measurement.** For the accessibility bug B1, `elementFromPoint` measures where a tap actually lands, including invisible tap areas.
- **Clean state.** Every test gets a fresh browser context (empty `localStorage`).

### CI
`.github/workflows/deploy.yml` runs the type check and the full suite on every push and pull request, and uploads the HTML report as an artifact. GitHub Pages deploys from `main` **only when all tests pass**.

### What stays manual
Some things can't be automated well: real speech output, real GPS, the "Add to Home Screen" flow on a real iPhone, phone calls, and content accuracy. They stay in `docs/QA-checklist.md`.

## Tech
TypeScript, Vite, Leaflet, vite-plugin-pwa (Workbox). Map data © OpenStreetMap contributors. Hosting: GitHub Pages (free).
