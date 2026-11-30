# Exploratory test report: Ennis Explorer v1

- **Date:** 29 November 2026
- **Tester:** Claude (Playwright MCP), for the owner to triage
- **Charter:** `docs/QA-checklist.md`, sections 1–6, at phone size
- **Build:** `npm run build` + `npm run preview` (http://localhost:4173), commit `879a017` + Playwright install
- **Browser:** Playwright Chromium 1.65 (bundled), viewport 390×844, online and offline
- **Screenshots:** `docs/2026-11-29-exploratory-screenshots/`

## Summary

The app works well. All 6 tabs open, the main flows work, there are **no console errors**, and **offline mode works**. Big text (Aa) causes no horizontal overflow on any tab.

I found **7 bugs** (none critical) and **8 improvement ideas**. Most bugs are about accessibility, which matters a lot for the two main users.

| Severity | Count | IDs |
|---|---|---|
| High | 1 | B1 |
| Medium | 3 | B2, B3, B4 |
| Low | 3 | B5, B6, B7 |

**Triage:** for each item, write **Fix**, **Skip** or **Later** in the "Decision" column of the table at the end.

## What passed

| Area | Result |
|---|---|
| First open | Welcome shows once. After reload it does not show again. |
| Map | 14 pins by default (History + Help). Pin → pop-up → "Read more" opens the right story. |
| Layers | Pharmacy on: 14 → 29 pins. The setting stays after reload. |
| Stories | "Read more" / "Show less" works. Green word → meaning + Ukrainian → "‹ Back" returns to the same story, and "Read more" stays open. |
| Show on map | Closes the story, opens the Map tab and the right pop-up. |
| Words | Save word → ⭐ Saved → shows in "My words" → still there after reload. Practice uses saved words only. |
| Settings | УКР hides Ukrainian on the tabs, titles and map pop-ups. Aa: no overflow, nav labels are not cut. |
| Escape key | Closes the sheet. |
| Offline | The service worker controls the page. Offline reload: the "No internet" banner shows, 11 History cards render, Safety shows the 112/999 buttons. The banner hides when back online. |
| Console | 0 errors. 1 warning (see I8). |
| Source links | 66 links. 64 open a real page (some through redirects). See B4 for the rest. |

## Bugs

### B1. Many tap targets are smaller than 44 px (High)
- **Rule:** CLAUDE.md content rule 8 says tap targets must be at least 44–48 px. The users are older people.
- **Steps:** open each tab and measure the buttons and links.
- **Actual** (height × width in px):
  - Green word buttons in text (`.word`): **28 px high**. Some are 27 px wide, e.g. a short word. These are the main learning feature.
  - Map pop-up close button (✕): **24×24**.
  - "Where is this from?" (`summary`): 40 px. The source links in it: 18 px high.
  - Aa and УКР top buttons: 40 px high. Layer chips, `.btn-small` (🗺️ Map, Show pharmacies) and 📞 phone links: 42 px.
  - Map zoom +/−: 40×40. Map pins: 40×40.
- **Expected:** at least 44 px, ideally 48 px.
- **Suggested fix:** in `style.css`, raise `min-height` to 44–48 px for `.top-btn`, `.layer-chip`, `.btn-small`, `.tel` and `.sources summary`. Give `.word` vertical padding, or a bigger invisible hit area with `::before`. Make the Leaflet pop-up close button and zoom controls bigger with CSS.

### B2. Keyboard focus escapes the open sheet (Medium, accessibility)
- **Steps:** History → open "Ennis Friary" → press Tab about 11 times.
- **Actual:** focus leaves the sheet and goes to the page behind it, which stays active (`main` is not `inert`). The sheet says `aria-modal="true"`, so screen readers expect focus to stay inside it.
- **Expected:** focus stays inside the sheet while it is open.
- **Suggested fix:** in `openSheet()` set `inert` on `main`, `.topbar` and `#nav`, and remove it in `closeSheet()`.

### B3. Focus is lost after some actions (Medium, accessibility)
- **Steps / actual:**
  1. Story → green word → "‹ Back": focus goes to `<body>`.
  2. Word → "☆ Save word": the button is replaced (`outerHTML`), so focus goes to `<body>`.
  3. Practice → tap the card: the whole sheet is redrawn and focus jumps to ✕ Close. Because the card is a new element, its `aria-live` doesn't announce the meaning.
  4. Closing the welcome sheet: focus goes to `<body>`.
- **Expected:** focus stays on, or returns to, the control the person used.
- **Suggested fix:** after Back, focus the story title or the word button that was tapped. For Save, change the button's text and `aria-pressed` instead of replacing it. For Practice, update only the card's content.

### B4. Two source links are broken or blocked (Medium, content rule 3)
- **Actual:**
  - `https://clarecoco.ie/your-council/[news]/taoiseach-simon-harris-officially-opens-clare-s-new-county-library-and-cultural-centre.html` returns **404**. It's used in `developments.json` (library) and `newcomers.json`.
  - `https://clarelibrary.ie/eolas/coclare/songs/cmc/west_clare_railway_msflanagan.htm` redirects to `clarelibraries.ie/localstudies/…`, which shows a bot check ("Just a moment…"). I can't tell whether the page still exists, so check it on your phone.
  - 2 other Clare Council links and some gov.ie and Clare Live links still work only through redirects to new addresses. They are fine for now.
- **Expected:** every source opens the right page.
- **Suggested fix:** find the new address of the Clare Council library news item and update both files. Update links that redirect to their final URL. Add an optional link check (`npm run check-links`) that you run before releases, not on every build, because external sites can be slow or block bots.

### B5. Map pop-up "Read more" opens the story several times (Low)
- **Steps:** Map → tap the Ennis Friary pin → "Read more". Close it. Tap the pin again → "Read more".
- **Actual:** the sheet is redrawn **2 times** on the first click and **3 times** on the second. It goes up by one each time the pop-up opens again. The person doesn't see it, but it's a growing listener leak.
- **Cause:** `map.ts` adds a new click listener on every `popupopen`, and the global click handler in `main.ts` also handles `[data-open]`.
- **Suggested fix:** remove the `popupopen` listener in `map.ts`. The global handler already catches the click, and Leaflet does not stop it (the double count shows this). Or add the listener once in `storyPopup()`.

### B6. Ukrainian text in map pop-ups has no `lang="uk"` (Low, accessibility)
- **Actual:** `map.ts` `storyPopup()` renders `<div class="uk-hint">` without `lang="uk"`, so a screen reader reads Ukrainian with an English voice.
- **Expected:** `lang="uk"` on all Ukrainian text (content rule 8).
- **Suggested fix:** add `lang="uk"` in `storyPopup()`.

### B7. With УКР off, some Ukrainian still shows (Low, needs your decision)
- **Actual** with УКР off:
  - Words tab: translations under every word and phrase (`.uk-small`) are still shown.
  - Practice card: "· Торкніться, щоб побачити переклад" is shown.
  - Welcome button: "Почнімо!" is shown.
  - Word sheet: the 🇺🇦 translation is shown.
- **Question:** the checklist says "УКР hides the Ukrainian help **everywhere**". On the Words tab and in the word sheet the translation is arguably the content, not help. My suggestion:
  - Keep the translation in the word sheet and on the flashcard back.
  - Hide the hints in the Practice prompt and on the welcome button.
  - You decide about the Words tab list.

## Improvement ideas

| ID | Idea | Why |
|---|---|---|
| I1 | **The phone Back button closes the sheet** instead of leaving the app. Today `history.length` is 2, and tabs use `replaceState`, so Android Back exits the app even with a story open. Push a history entry when the sheet opens, and close the sheet on `popstate`. | Android users press Back to close things. Leaving the app by accident is confusing. |
| I2 | **"‹ Back" returns to the same scroll position** in the story. Now it jumps to the top (I measured 203 px → 0). | Readers lose their place after looking up a word near the end of a long story. |
| I3 | **Show that there are more layers.** Only about 2 of 7 layer chips fit on screen. Add a fade or arrow at the right edge, or wrap them into 2 rows. | Pharmacy, Defibrillator and Shops are hidden off-screen. |
| I4 | **Scroll the layer chip into view** after "Show pharmacies" or "Show defibrillators" (Safety tab). Now the active chip is off-screen. | Shows the person which layer was turned on. |
| I5 | **Practice with 1–2 saved words:** "Next" shows the same card (1 / 1). Say "You have only 1 saved word: practise all words?" or mix in random words. | Otherwise it looks broken. |
| I6 | **Phone number in map pop-ups as a big button**, like on the Safety tab (now a small text link). | Easier to tap in an emergency. |
| I7 | **"Where is this from?" summary to 48 px** and source links with more spacing (with B1). | Easier to tap. |
| I8 | **Add `<meta name="mobile-web-app-capable" content="yes">`** next to the Apple one (the console warns it's deprecated). | Removes the only console warning. Keep the Apple tag for older iPhones. |

## Not covered (manual checks on a real phone)

- Real speech output (🔊), voice choice and stopping when the sheet closes.
- "Where am I?" with real GPS, and "allow / deny" location (needs a real phone, or a separate Playwright test with fake geolocation).
- Real iOS Safari and "Add to Home Screen" (WebKit tests will cover only part of this).
- Phone calls from 📞 links.
- Content accuracy (opening times, development statuses), part 7 of the checklist.

## Triage table (fill in)

| ID | Short title | Severity | Decision (Fix / Skip / Later) | Notes |
|---|---|---|---|---|
| B1 | Tap targets < 44 px | High | Fix | Invisible 44 px tap areas where possible, little visual change. Green words: about 36–40 px (inline exception). |
| B2 | Focus escapes the sheet | Medium | Fix | |
| B3 | Focus lost after actions | Medium | Fix | |
| B4 | Broken / blocked source links | Medium | Fix | Claude finds the new link, owner approves. Owner checks the West Clare Railway link on a phone. |
| B5 | Pop-up "Read more" opens several times | Low | Fix | |
| B6 | No `lang="uk"` in pop-ups | Low | Fix | |
| B7 | УКР off still shows some Ukrainian | Low | Fix (partly) | Word translations stay for learning: Words tab list, word sheet, flashcard back. УКР hides the Practice prompt hint and "Почнімо!". |
| I1 | Phone Back closes the sheet | Idea | Fix | |
| I2 | Back keeps the scroll position | Idea | Fix | |
| I3 | Show that more layers exist | Idea | Fix | |
| I4 | Scroll to the active layer chip | Idea | Fix | |
| I5 | Practice with few saved words | Idea | Fix | |
| I6 | Bigger phone button in pop-ups | Idea | Fix | |
| I7 | Bigger sources summary and links | Idea | Fix | Together with B1 |
| I8 | `mobile-web-app-capable` meta tag | Idea | Fix | |

Triage done by the owner on 30 Nov 2026.

## v2 status (30 Nov 2026)

All approved items are fixed on the `v2` branch, and each has a passing test in `tests/v2/`, except B4.

| ID | Fix |
|---|---|
| B1 / I7 | Invisible tap areas (`::after`, padding) on the top buttons, layer chips, small buttons and 📞 links. Pins have a 48 px tap box. Zoom buttons and the pop-up ✕ are 44 px. Source links are 44 px rows. Green words get about 36 px of tap area, and story text has more space between lines (line-height 2). |
| B2 | The page behind the sheet is `inert`, and Tab / Shift+Tab loop inside the sheet. |
| B3 | Focus returns to the tapped word after "‹ Back". "Save word" updates the same button. Practice updates only the card. Closing the welcome focuses the current tab. |
| B5 | Removed the extra `popupopen` listener. One click handler opens the story once. |
| B6 | `lang="uk"` on Ukrainian titles in pop-ups. |
| B7 | УКР off hides the Practice hint and "Почнімо!". Word translations stay (owner decision). |
| I1 | Opening a sheet adds a history entry, so the phone's Back button closes it. (The welcome sheet has no entry, because browsers skip entries added before the first tap.) |
| I2 | "‹ Back" restores the story's scroll position. |
| I3 | A "›" button and a fade show that more layers exist. The button scrolls the row and hides at the end. |
| I4 | After "Show pharmacies / defibrillators / on map", the layer chip scrolls into view. |
| I5 | With 1–2 saved words, Practice offers "Practise all words". |
| I6 | The phone number in map pop-ups is a big 📞 button. |
| I8 | Added `<meta name="mobile-web-app-capable">`. |
| Extra | Map pop-ups open below the layer bar, so the "›" button never covers them. |

**B4 fixed (owner approved on 30 Nov 2026).** The old council press release was removed, and there is no new address for it. It was replaced with these sources:
- Clare County Council, *Annual Report 2024*, page 72: "officially opened by an Taoiseach, Simon Harris on 15th November". https://www.clarecoco.ie/sites/default/files/2025-10/annual-report-2024-58430.pdf
- Clare County Council, *Library Service*: "Library membership is free of charge to all". https://www.clarecoco.ie/arts-culture-and-libraries/library/library-service

Neither page names the "Causeway Link" or "Harmony Row", so those details were removed from `developments.json` and `newcomers.json`. The "Site visit" link now uses its final address. Screenshots: `docs/2026-11-30-v2-screenshots/`.
