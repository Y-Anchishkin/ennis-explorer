import { test, expect } from '../fixtures';
import { history, developments, glossaryEntry, markedWords, STATUS_LABEL } from '../data/content';

// Data-driven tests: one test per story, generated from src/content/*.json.
// New stories are covered automatically.

test.describe('Every history story', () => {
  for (const story of history) {
    test(`"${story.title}" opens with its text, words and sources`, async ({ app }) => {
      const { sheet } = app;
      await app.open('history');
      await app.openStory('history', story.id, story.title);

      if (story.titleUk) await expect(sheet.body.locator('.uk-hint').first()).toHaveText(story.titleUk);
      await expect(sheet.readMore).toHaveCount(story.more ? 1 : 0);
      await expect(sheet.showOnMap).toHaveCount(story.lat !== undefined ? 1 : 0);
      await expect(sheet.sources.locator('a')).toHaveCount(story.sources.length);

      // No [[word]] marks are left as raw text
      await expect(sheet.body).not.toContainText('[[');

      // Every green word opens its glossary meaning
      if (story.more) await sheet.readMore.click();
      const keys = [...new Set([...markedWords(story.easy), ...markedWords(story.more), ...markedWords(story.visit)])];
      await expect(sheet.words).toHaveCount(
        markedWords(story.easy).length + markedWords(story.more).length + markedWords(story.visit).length,
      );
      for (const key of keys) {
        const entry = glossaryEntry(key)!;
        expect(entry, `[[${key}]] is in words.json`).toBeDefined();
        await sheet.word(entry.en).click();
        await sheet.expectOpen(entry.en);
        await expect(sheet.meaning).toHaveText(entry.simple);
        await sheet.backButton.click();
        await sheet.expectOpen(story.title);
      }
    });
  }

  for (const story of history.filter((s) => s.lat !== undefined)) {
    test(`"${story.title}" has a map pin that opens the same story`, async ({ app }) => {
      await app.open('history');
      await app.openStory('history', story.id, story.title);
      await app.sheet.showOnMap.click();
      await expect(app.popup).toContainText(story.title);
      if (story.approx) await expect(app.popup).toContainText('The pin shows the area');

      await app.popup.locator('[data-open]').click();
      await app.sheet.expectOpen(story.title);
    });
  }
});

test.describe('Every development (Changes tab)', () => {
  test('cards are grouped by status in the order done → in progress → planned → stopped', async ({ app }) => {
    await app.open('changes');
    const order = (['done', 'in-progress', 'planned', 'cancelled'] as const).filter((st) =>
      developments.some((d) => d.status === st),
    );
    await expect(app.panel('changes').locator('.group-title')).toHaveText(
      order.map((st) => new RegExp(STATUS_LABEL[st])),
    );
    const expectedTitles = order.flatMap((st) => developments.filter((d) => d.status === st).map((d) => d.title));
    await expect(app.panel('changes').locator('.card .card-title')).toHaveText(expectedTitles);
  });

  for (const dev of developments) {
    test(`"${dev.title}" shows its status, date and sources`, async ({ app }) => {
      const { sheet } = app;
      await app.open('changes');
      await expect(app.card('changes', dev.id).locator('.chip')).toHaveText(dev.when);
      await app.openStory('changes', dev.id, dev.title);

      const badge = sheet.body.locator('.badge');
      await expect(badge).toHaveClass(new RegExp(`badge-${dev.status}`));
      await expect(badge).toContainText(STATUS_LABEL[dev.status]);
      await expect(badge).toContainText(dev.when);
      await expect(sheet.sources.locator('a')).toHaveCount(dev.sources.length);
      await expect(sheet.showOnMap).toHaveCount(dev.lat !== undefined ? 1 : 0);
      await expect(sheet.body).not.toContainText('[[');
    });
  }
});
