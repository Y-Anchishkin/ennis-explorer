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

## Tech
TypeScript, Vite, Leaflet, vite-plugin-pwa (Workbox). Map data © OpenStreetMap contributors. Hosting: GitHub Pages (free).
