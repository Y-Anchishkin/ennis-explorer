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
- `.github/workflows/deploy.yml`: on every push to `main`, it runs `npm ci` → `npm run build` (with `BASE_PATH=/<repo>/`) → deploys to Pages.

## Commands
```bash
npm install
npm run dev      # http://localhost:5173
npm run check    # content checks only
npm run build    # content checks + tsc + vite build → dist/
npm run preview  # serve dist/ (needed to test the service worker / offline)
```

## Content rules (important; keep them)
1. **Simple English (about A2 level).** Short sentences, one idea per sentence, common words. Each story has `easy` (short) and an optional `more` (longer).
2. **Glossary words:** mark them as `[[word]]` or `[[word|shown form]]`. Every marked word **must** exist in `words.json` with `simple` (an easy English meaning), `uk` (Ukrainian) and an optional `example`. Plural forms go in `forms`.
3. **Every fact needs a source.** Each item has `sources: [{title, url}]` with https links. Do not add facts from memory. If you can't verify something, leave it out, or write "We did not find…".
4. **Dates matter.** Developments have a `status` (`done` | `in-progress` | `planned` | `cancelled`) and a `when`. Information was last checked on **28 Nov 2026**.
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

## Next phase: testing (agreed plan)
1. **Fix the owner's "minor comments"** from his manual testing first (ask him for them).
2. **Exploratory session with Playwright MCP** (`claude mcp add playwright npx @playwright/mcp@latest`). Use `docs/QA-checklist.md` as the charter and test at phone size (390×844). Write the findings to a dated report in `docs/`.
3. **Regression suite with Playwright Test Agents:**
   - Install `@playwright/test`.
   - Add `playwright.config.ts`: `webServer` runs `npm run build && npm run preview`. Projects: Chromium (Pixel-like) and WebKit (iPhone-like).
   - Add `tests/seed.spec.ts`. It opens the app and closes the welcome sheet (`#sheet-close-2`).
   - Run `npx playwright init-agents --loop=claude`, then planner → owner reviews the plan in `specs/` → generator → healer.
   - **Rule:** the healer may fix locators but must **not** change assertions/expected results without the owner's OK. Review `test.fixme()` additions.
4. **CI:** add a test job to `deploy.yml` so that Pages deploys only when the tests pass.

### Testing tips for this app
- Do **not** assert on map tile images (network-dependent). Assert on pins (`.leaflet-marker-icon`), pop-ups and the sheet.
- The same `[data-open]` / `[data-show-map]` buttons can exist in a hidden map pop-up and in a tab. Scope selectors to the tab (e.g. `#tab-history [data-open=…]`).
- Clear `localStorage` between tests, or the welcome sheet / saved layers will change behaviour.
- Offline test: build + preview, wait for `navigator.serviceWorker.controller`, then `context.setOffline(true)` and reload.
- Cannot be automated well: real speech output, the real "Add to Home Screen" flow, real GPS, real iOS Safari. Keep these in the manual checklist.
