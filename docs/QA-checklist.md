# Manual test checklist: Ennis Explorer

Test on a **real phone**: one iPhone (Safari) and one Android (Chrome), if you can.
✅ = pass, ❌ = bug. Write the bug with steps, expected result and actual result.

## 1. First open
- [ ] The welcome message shows only the first time (open the app again → no welcome).
- [ ] The map shows Ennis town centre, with blue 🏛️ and red 🆘 pins.
- [ ] The bottom menu has 6 tabs. Every tab opens.

## 2. Map
- [ ] Every layer button (History, Changes, Help, Good to know, Pharmacy, Defibrillator, Shops) turns pins on and off.
- [ ] Close the app and open it again → the same layers are still on.
- [ ] Tap a pin → a pop-up opens → "Read more" opens the story.
- [ ] Pins with a dashed border say "The pin shows the area" (e.g. The Cloister).
- [ ] "Where am I?": allow location → blue dot. Deny location → a clear message.
- [ ] "Centre" goes back to the town centre.
- [ ] Phone numbers in pop-ups start a call.

## 3. Stories (History / Changes)
- [ ] "Read more" opens and closes the longer text.
- [ ] 🔊 Listen reads the text aloud (check the volume). It stops when you close the story.
- [ ] Tap a green word → meaning + Ukrainian → "‹ Back" returns to the same story.
- [ ] "Show on map" closes the story and opens the right pin.
- [ ] "Where is this from?" opens the sources. Every link opens a real page.

## 4. Words
- [ ] ☆ Save word → ⭐ Saved. The word shows in "My words".
- [ ] Tap ⭐ Saved again → the word is removed from "My words".
- [ ] Practise: tap the card → it shows Ukrainian. "Next" shows a new word.
- [ ] Practise uses only saved words when there are some, and all words when there are none.
- [ ] 🔊 works for phrases.

## 5. Settings
- [ ] **Aa** makes all the text bigger. Nothing overlaps or gets cut off.
- [ ] **УКР** hides and shows the Ukrainian help everywhere (tabs, titles, buttons).
- [ ] Both settings stay after the app is closed and opened again.

## 6. Install and offline (PWA)
- [ ] iPhone: Share → Add to Home Screen → the icon shows → it opens without the browser bar.
- [ ] Android: ⋮ → Install app → the same.
- [ ] Turn on airplane mode → open the app → the stories, words and safety tabs work, and the "No internet" message shows.
- [ ] Offline: the map shows only areas you looked at before (this is expected).
- [ ] Change a text on GitHub → wait for the Action → reopen the app (maybe twice) → the new text shows.

## 7. Content (check every 3 months)
- [ ] Opening times and prices (Friary, Museum, Injury Unit) are still correct.
- [ ] Development statuses are up to date (check Clare Echo, Clare Champion, Clare FM).
- [ ] Safety notes are still recent (older than 2–3 years → remove them).
- [ ] Bus routes NS1/NS2 are still running.

## Ideas for later: Playwright automation
These checks are good first automated tests:
1. Open each tab → check that the heading is visible.
2. Open a story → click a `.word` → check the Ukrainian text → click Back → check the story title.
3. Save a word → reload → check it is still in "My words".
4. Toggle УКР → check `.uk-hint` is hidden.
5. Go offline (`context.setOffline(true)`) → reload → the History cards still render.
