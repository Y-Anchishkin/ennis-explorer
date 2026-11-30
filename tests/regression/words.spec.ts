import { test, expect } from '../fixtures';
import { words } from '../data/content';

// v1 behaviour of the Words tab, saved words and practice (flash cards).

const sorted = [...words.glossary].sort((a, b) => a.en.localeCompare(b.en));
const allWords = (app: { panel: (t: 'words') => import('@playwright/test').Locator }) =>
  app.panel('words').locator('.word-list').last().locator('.word-row');

test.describe('Words tab', () => {
  test(`lists all ${words.glossary.length} words A–Z with Ukrainian`, async ({ app }) => {
    await app.open('words');
    await expect(allWords(app).locator('span:first-child')).toHaveText(sorted.map((w) => w.en));
    await expect(allWords(app).locator('.uk-small')).toHaveText(sorted.map((w) => w.uk));
  });

  test('every word in the A–Z list opens its meaning', async ({ app }) => {
    test.slow(); // 57 words
    await app.open('words');
    for (const w of sorted) {
      await app.panel('words').locator(`.word-row[data-word="${w.en}"]`).last().click();
      await app.sheet.expectOpen(w.en);
      await expect(app.sheet.meaning).toHaveText(w.simple);
      await expect(app.sheet.ukrainian).toContainText(w.uk);
      if (w.example) await expect(app.sheet.body.locator('.example')).toContainText(w.example);
      await app.page.keyboard.press('Escape');
    }
  });

  test(`shows all ${words.phrases.length} useful phrases`, async ({ app }) => {
    await app.open('words');
    await expect(app.panel('words').locator('.phrase-en')).toHaveText(words.phrases.map((p) => p.en));
  });

  test('"Word of the day" opens that word', async ({ app }) => {
    await app.open('words');
    const today = app.panel('words').locator('.today-word');
    const word = (await today.textContent())!.trim();
    await today.click();
    await app.sheet.expectOpen(word);
  });

  test('with no saved words, "My words" explains how to save one', async ({ app }) => {
    await app.open('words');
    await expect(app.panel('words')).toContainText('No saved words yet');
    await expect(app.practiceButton).toContainText('Practise words');
  });

  test('word translations stay visible when УКР is off (owner decision B7)', async ({ app }) => {
    await app.open('words');
    await app.setUkrainian(false);
    await expect(allWords(app).locator('.uk-small').first()).toBeVisible();
  });
});

test.describe('Saved words', () => {
  test('save from a story → shows in "My words" with ⭐ → stays after reload', async ({ app, page }) => {
    await app.open('history');
    await app.openStory('history', 'ennis-friary', 'Ennis Friary');
    await app.sheet.word('friary').click();

    await expect(app.sheet.saveWord).toHaveAttribute('aria-pressed', 'false');
    await app.sheet.saveWord.click();
    await expect(app.sheet.saveWord).toHaveAttribute('aria-pressed', 'true');
    await expect(app.sheet.saveWord).toContainText('Saved');
    await app.sheet.close();

    await app.goTo('words');
    const myWords = app.panel('words').locator('.word-list').first();
    await expect(myWords.locator('[data-word="friary"]')).toContainText('⭐ friary');
    await expect(app.practiceButton).toContainText('my saved words');

    await page.reload();
    await expect(app.panel('words').locator('.word-list').first().locator('[data-word="friary"]')).toBeVisible();
  });

  test('un-saving a word removes it from "My words"', async ({ app }) => {
    await app.seedStorage({ savedWords: ['friary'] });
    await app.page.goto('/#words');
    await app.panel('words').locator('.word-list').first().locator('[data-word="friary"]').click();
    await expect(app.sheet.saveWord).toHaveAttribute('aria-pressed', 'true');
    await app.sheet.saveWord.click();
    await expect(app.sheet.saveWord).toHaveAttribute('aria-pressed', 'false');
    await app.sheet.close();
    await expect(app.panel('words')).toContainText('No saved words yet');
  });
});

test.describe('Practice', () => {
  test('with no saved words: uses all words, tap shows the meaning, Next moves on', async ({ app }) => {
    const { sheet } = app;
    await app.open('words');
    await app.practiceButton.click();
    await expect(sheet.body).toContainText(`1 / ${words.glossary.length}`);
    await expect(sheet.flashcard.locator('.flash-uk')).toHaveCount(0);

    await sheet.flashcard.click();
    const en = (await sheet.flashcard.locator('.flash-en').textContent())!;
    const entry = words.glossary.find((w) => w.en === en)!;
    await expect(sheet.flashcard.locator('.flash-uk')).toHaveText(entry.uk);
    await expect(sheet.flashcard.locator('.flash-simple')).toHaveText(entry.simple);

    await sheet.flashNext.click();
    await expect(sheet.body).toContainText(`2 / ${words.glossary.length}`);
    await expect(sheet.flashcard.locator('.flash-uk')).toHaveCount(0);
  });

  test('uses only saved words, and goes round after the last card', async ({ app }) => {
    const saved = ['friary', 'monk', 'abbey'];
    await app.seedStorage({ savedWords: saved });
    await app.page.goto('/#words');
    await app.practiceButton.click();

    const seen = new Set<string>();
    for (let i = 1; i <= saved.length; i++) {
      await expect(app.sheet.body).toContainText(`${i} / ${saved.length}`);
      seen.add((await app.sheet.flashcard.locator('.flash-en').textContent())!);
      await app.sheet.flashNext.click();
    }
    expect([...seen].sort()).toEqual([...saved].sort());
    await expect(app.sheet.body).toContainText(`1 / ${saved.length}`);
  });
});
