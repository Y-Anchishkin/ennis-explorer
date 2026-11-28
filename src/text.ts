// Turns content text into safe HTML.
// Words written like [[word]] become green buttons. Tap them to see the meaning.

import wordsData from './content/words.json';
import type { Word, WordsContent } from './types';

const words = (wordsData as WordsContent).glossary;

const index = new Map<string, Word>();
for (const w of words) {
  index.set(w.en.toLowerCase(), w);
  for (const f of w.forms ?? []) index.set(f.toLowerCase(), w);
}

export function findWord(text: string): Word | undefined {
  return index.get(text.toLowerCase());
}

export function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Escape the text, then make [[word]] marks into tappable buttons. */
export function richText(s: string): string {
  // The punctuation right after a word stays on the same line as the word.
  return esc(s).replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]([.,;:!?)”]*)/g, (_m, key: string, shown: string | undefined, punct: string) => {
    const w = findWord(key);
    const label = shown ?? key;
    if (!w) return label + punct;
    return `<span class="nw"><button type="button" class="word" data-word="${esc(w.en)}">${label}</button>${punct}</span>`;
  });
}

export function plain(s: string): string {
  return s.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_m, w, shown) => shown ?? w);
}
