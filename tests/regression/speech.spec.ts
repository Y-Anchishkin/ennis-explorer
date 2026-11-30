import { test, expect, recordSpeech } from '../fixtures';
import { history } from '../data/content';

// 🔊 Listen: we can't hear the voice in a test, so we replace the phone's voice with a
// recorder and check WHAT would be read aloud, and how (language, speed).

const friary = history.find((s) => s.id === 'ennis-friary')!;
const plain = (s: string) => s.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_m, w, shown) => shown ?? w);

test.beforeEach(async ({ page }) => {
  const hasVoice = await page.evaluate(() => 'speechSynthesis' in window);
  test.skip(!hasVoice, 'This browser has no speechSynthesis');
});

test('story "Listen" reads the whole story without [[ ]] marks, in English', async ({ app, page }) => {
  const spoken = await recordSpeech(page);
  await app.open('history');
  await app.openStory('history', friary.id, friary.title);
  await app.sheet.body.getByRole('button', { name: /Listen/ }).click();

  const said = await spoken();
  expect(said).toHaveLength(1);
  expect(said[0].text).toBe(plain(friary.easy + ' ' + friary.more));
  expect(said[0].text).not.toContain('[[');
  expect(said[0].lang).toMatch(/^en/);
  expect(said[0].rate).toBeCloseTo(0.9);
});

test('word "Listen" reads the word slowly', async ({ app, page }) => {
  const spoken = await recordSpeech(page);
  await app.open('history');
  await app.openStory('history', friary.id, friary.title);
  await app.sheet.word('friary').click();
  await app.sheet.body.getByRole('button', { name: /Listen/ }).first().click();

  const said = await spoken();
  expect(said.at(-1)).toMatchObject({ text: 'friary' });
  expect(said.at(-1)!.rate).toBeCloseTo(0.7);
});

test('phrase 🔊 reads the phrase', async ({ app, page }) => {
  const spoken = await recordSpeech(page);
  await app.open('words');
  const first = app.panel('words').locator('.phrase').first();
  const text = (await first.locator('.phrase-en').textContent())!;
  await first.getByRole('button').click();
  expect((await spoken()).at(-1)!.text).toBe(text);
});
