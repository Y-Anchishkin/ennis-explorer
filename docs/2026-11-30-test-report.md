# Test report: Ennis Explorer v2 (30 Nov 2026)

**Result: 266 passed, 0 failed, 0 flaky, 4 skipped (with a reason). Run time: 39 s.**

| | |
|---|---|
| App | [Ennis Explorer](https://y-anchishkin.github.io/ennis-explorer/), a phone web app (PWA) for exploring Ennis, Ireland, and learning English |
| Version | `main` at `71e91c2` (v2, merged in [PR #1](https://github.com/Y-Anchishkin/ennis-explorer/pull/1)) |
| Tool | Playwright Test 1.65.1 + TypeScript |
| Browsers | `android-chromium` (Pixel 7 profile) and `iphone-webkit` (iPhone 14 profile) |
| Test target | The real production build (`vite build` + `vite preview`), the same files that go live |
| Full report | [Playwright HTML report](2026-11-30-test-report/index.html). Download the folder and open `index.html`, or run `npx playwright show-report docs/2026-11-30-test-report` |
| CI | The same suite runs in [GitHub Actions](https://github.com/Y-Anchishkin/ennis-explorer/actions/workflows/deploy.yml) on every push and pull request. The site deploys only when it passes. |

![Playwright HTML report: 266 passed, 0 failed, 0 flaky, 4 skipped](2026-11-30-test-report-screenshots/01-overview.png)

## What the suite covers

There are 135 tests, and each one runs on both phone profiles, so 270 runs in total.

| Area | Test file | Android | iPhone | What it checks |
|---|---|---|---|---|
| Smoke | `seed.spec.ts` | 1 ✅ | 1 ✅ | The app starts and the welcome sheet closes |
| Stories | `regression/stories.spec.ts` | 11 ✅ | 11 ✅ | History tab, bottom sheet, "Read more", green words, "‹ Back", closing the sheet 3 ways, sources |
| Content (data-driven) | `regression/content-stories.spec.ts` | 30 ✅ | 30 ✅ | One test **per story and per development**, generated from the JSON content: text, every green word, the map pin round-trip |
| Map | `regression/map.spec.ts` | 16 ✅ | 15 ✅, 1 ⏭ | Each layer alone, pin counts, saved layers, Directions link, "Where am I?" with mocked geolocation |
| Safety and guides | `regression/safety-and-guides.spec.ts` | 14 ✅ | 14 ✅ | Emergency numbers, pharmacies, defibrillators, newcomer guides |
| Words | `regression/words.spec.ts` | 10 ✅ | 10 ✅ | A–Z list, all 57 words open, saved words survive a reload, flash-card practice |
| Settings and links | `regression/settings.spec.ts` | 14 ✅ | 14 ✅ | Welcome on first visit only, УКР (Ukrainian help) on/off, larger text with no sideways scroll, `#tab` links |
| Speech | `regression/speech.spec.ts` | 3 ✅ | 3 ✅ | 🔊 reads the right text, language and speed (the phone voice is replaced by a recorder) |
| Offline / PWA | `regression/pwa-offline.spec.ts` | 2 ✅ | 2 ✅ | Manifest and icons, and the app works offline through the service worker |
| Accessibility | `regression/accessibility-basics.spec.ts` | 6 ✅ | 5 ✅, 1 ⏭ | Page language, skip link, accessible names, alt text, modal dialog, focus return, `aria-pressed` |
| v2 bug fixes | `v2/bugs.spec.ts` | 21 ✅ | 19 ✅, 2 ⏭ | One or more tests per bug, B1–B7 (see below) |
| v2 ideas | `v2/ideas.spec.ts` | 7 ✅ | 7 ✅ | One test per new feature, I1–I8 |
| **Total** | | **135 ✅** | **131 ✅, 4 ⏭** | |

### Skipped tests (4, all on the iPhone profile)

Each skip is written in the code with its reason. These cases are left for manual testing on a real iPhone. The [manual checklist](QA-checklist.md) already covers the denied-location case.

| Test | Reason |
|---|---|
| The skip link goes to the content | Safari moves Tab focus only to form fields by default |
| B2: the Tab key keeps focus inside the open sheet | Same Safari Tab behaviour |
| B1: a map pin is at least 44 px tall | WebKit hit-tests the rotated pin shape differently |
| Location not allowed: explains how to allow it | Playwright WebKit cannot simulate a denied location prompt |

## From exploratory testing to regression tests

1. **Exploratory session (29 Nov):** the app was tested at phone size with the Playwright MCP, and the session found 7 bugs (B1–B7) and 8 improvement ideas (I1–I8). See the [exploratory test report](2026-11-29-exploratory-test-report.md).
2. **Bugs as tests first:** each bug and idea became a test **before** the fix. The tests were marked as expected failures with a small `bug(id)` helper (`test.fail()`), so CI stayed green while the bugs were open. `npm run test:v2` showed their real state.
3. **Fixes:** when a fix landed, its `bug()` mark was removed. Now all of them pass, and they protect against the bug coming back.

| ID | Problem found | Checked by |
|---|---|---|
| B1 | Tap targets smaller than 44 px | Measures the real tap area with `elementFromPoint`, for each control type |
| B2 | Keyboard focus escaped the open sheet | Tab / Shift+Tab stay inside the sheet |
| B3 | Focus was lost after "‹ Back", "Save word", a flash card and the welcome | 4 focus tests |
| B4 | A broken source link (404) | The new source is in the content |
| B5 | A map pop-up's "Read more" opened the story several times | Opens once, also after re-opening |
| B6 | Ukrainian text in map pop-ups without `lang="uk"` | Attribute check |
| B7 | УКР off still showed some Ukrainian | Hint hidden, word translations kept (owner decision) |
| I1–I8 | Phone Back closes the sheet, scroll position kept, more-layers button, and more | One test each |

![Filtering the report by bug ID](2026-11-30-test-report-screenshots/02-filter-bug-tests.png)

![Steps of the B3 test: keyboard focus returns to the word after "‹ Back"](2026-11-30-test-report-screenshots/03-test-steps.png)

## How the suite is built

- **Page Object Model:** `tests/pages/app.page.ts` (tabs, map, settings) and `tests/pages/sheet.component.ts` (the bottom sheet).
- **Data-driven tests:** `tests/data/content.ts` reads the app's own JSON content. When a story or word is added, its tests appear by themselves.
- **Stable by design:**
  - Map tiles are stubbed, so there's no network dependency.
  - Each test starts with clean `localStorage`.
  - The service worker is off except in the offline test.
  - Assertions use web-first `expect` with no fixed waits.
- **Console-error guard:** a fixture fails any test that logs a console error or an uncaught page error.
- **Hard-to-test features:** speech is replaced with a recorder, geolocation is mocked, the offline test uses `context.setOffline()`, and reduced motion is emulated for scroll tests.
- **CI gate:** in GitHub Actions the type check (`tsc`) runs first, then both browsers, then the HTML report is uploaded. Deployment depends on this job.

## How to run it

```bash
npm ci
npx playwright install --with-deps
npm test            # full suite, both phones
npm run test:smoke  # @smoke tests only
npm run test:report # open the last HTML report
```

The suite was run with `npx playwright test` on macOS on 30 Nov 2026. CI runs the same suite on Ubuntu for every push.
