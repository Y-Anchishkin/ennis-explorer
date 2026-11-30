import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  Development,
  Guide,
  SafetyContent,
  ServicesContent,
  Story,
  WordsContent,
} from '../../src/types';

// The tests read the same content files as the app. When the owner adds a story or a word,
// the data-driven tests cover it automatically: no test code changes needed.

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src/content');
const read = <T>(file: string): T => JSON.parse(readFileSync(path.join(dir, file), 'utf8')) as T;

export const history = read<Story[]>('history.json');
export const developments = read<Development[]>('developments.json');
export const safety = read<SafetyContent>('safety.json');
export const services = read<ServicesContent>('services.json');
export const guides = read<Guide[]>('newcomers.json');
export const words = read<WordsContent>('words.json');

/** All [[word]] / [[word|shown]] marks in a text, as glossary keys. */
export function markedWords(text = ''): string[] {
  return [...text.matchAll(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g)].map((m) => m[1]);
}

/** Finds a glossary word by its English form or a plural form (like the app does). */
export function glossaryEntry(key: string) {
  const k = key.toLowerCase();
  return words.glossary.find((w) => w.en.toLowerCase() === k || w.forms?.some((f) => f.toLowerCase() === k));
}

export const hasPin = (s: Story) => s.lat !== undefined && s.lon !== undefined;

/** How many pins each map layer shows (the same rules as src/map.ts). */
export const PINS_PER_LAYER = {
  history: history.filter(hasPin).length,
  changes: developments.filter(hasPin).length,
  help: safety.helpPlaces.filter(hasPin).length + services.transport.length,
  notes: safety.notes.filter(hasPin).length,
  pharmacy: services.pharmacies.length,
  aed: services.defibrillators.length,
  shops: services.shops.length,
} as const;

export type LayerId = keyof typeof PINS_PER_LAYER;
export const LAYER_IDS = Object.keys(PINS_PER_LAYER) as LayerId[];
export const DEFAULT_LAYERS: LayerId[] = ['history', 'help'];

export const STATUS_LABEL: Record<Development['status'], string> = {
  done: 'Finished',
  'in-progress': 'Work going on',
  planned: 'Planned',
  cancelled: 'Stopped',
};
