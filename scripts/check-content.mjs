// Content checker. Runs before every build (npm run build).
// If you edit the files in src/content and make a mistake, this script
// tells you what is wrong, and the build stops.
import { readFileSync } from 'node:fs';

const load = (f) => JSON.parse(readFileSync(new URL(`../src/content/${f}`, import.meta.url), 'utf8'));

const errors = [];
const history = load('history.json');
const developments = load('developments.json');
const safety = load('safety.json');
const services = load('services.json');
const newcomers = load('newcomers.json');
const words = load('words.json');

// 1. Every [[word]] must exist in words.json (glossary)
const known = new Set();
for (const w of words.glossary) {
  known.add(w.en.toLowerCase());
  for (const f of w.forms ?? []) known.add(f.toLowerCase());
}
const collectText = (obj, path) => {
  if (typeof obj === 'string') {
    for (const m of obj.matchAll(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g)) {
      if (!known.has(m[1].toLowerCase())) errors.push(`${path}: the word "${m[1]}" is not in words.json`);
    }
  } else if (Array.isArray(obj)) obj.forEach((v, i) => collectText(v, `${path}[${i}]`));
  else if (obj && typeof obj === 'object') for (const [k, v] of Object.entries(obj)) collectText(v, `${path}.${k}`);
};
collectText({ history, developments, safety, newcomers }, 'content');

// 2. Every item needs an id, a title and at least one source with a https link
const needSources = [
  ...history.map((x) => ['history', x]),
  ...developments.map((x) => ['developments', x]),
  ...safety.helpPlaces.map((x) => ['safety.helpPlaces', x]),
  ...safety.noPinHelp.map((x) => ['safety.noPinHelp', x]),
  ...safety.notes.map((x) => ['safety.notes', x]),
  ...newcomers.map((x) => ['newcomers', x]),
];
const ids = new Set();
for (const [where, item] of needSources) {
  if (!item.id) errors.push(`${where}: an item has no "id"`);
  if (ids.has(item.id)) errors.push(`${where}: the id "${item.id}" is used twice`);
  ids.add(item.id);
  if (!item.title) errors.push(`${where}/${item.id}: no "title"`);
  if (!item.sources?.length) errors.push(`${where}/${item.id}: no sources`);
  for (const s of item.sources ?? []) {
    if (!/^https:\/\//.test(s.url)) errors.push(`${where}/${item.id}: source link must start with https:// (${s.url})`);
  }
}

// 3. Map pins must be inside the Ennis area
const inEnnis = (lat, lon) => lat > 52.79 && lat < 52.9 && lon > -9.06 && lon < -8.9;
const pins = [
  ...history, ...developments, ...safety.helpPlaces, ...safety.notes,
  ...services.pharmacies, ...services.defibrillators, ...services.shops, ...services.transport,
];
for (const p of pins) {
  if (p.lat === undefined && p.lon === undefined) continue;
  if (typeof p.lat !== 'number' || typeof p.lon !== 'number' || !inEnnis(p.lat, p.lon)) {
    errors.push(`pin "${p.id ?? p.name}": lat/lon (${p.lat}, ${p.lon}) is not in Ennis — check the numbers`);
  }
}

// 4. Development status must be one we know
const statuses = ['done', 'in-progress', 'planned', 'cancelled'];
for (const d of developments) {
  if (!statuses.includes(d.status)) errors.push(`developments/${d.id}: status "${d.status}" must be one of ${statuses.join(', ')}`);
}

if (errors.length) {
  console.error(`\n❌ Content check found ${errors.length} problem(s):\n`);
  for (const e of errors) console.error('  - ' + e);
  console.error('');
  process.exit(1);
}
console.log(`✅ Content check passed: ${history.length} history places, ${developments.length} developments, ${words.glossary.length} words.`);
