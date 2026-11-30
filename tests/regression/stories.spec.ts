import { test, expect } from '../fixtures';
import { history } from '../data/content';

// v1 behaviour of the History tab, the bottom sheet and green words.

const friary = history.find((s) => s.id === 'ennis-friary')!;

test.describe('History tab', () => {
  test.beforeEach(async ({ app }) => {
    await app.open('history');
  });

  test(`lists all ${history.length} stories in content order @smoke`, async ({ app }) => {
    const titles = app.panel('history').locator('.card .card-title');
    await expect(titles).toHaveText(history.map((s) => s.title));
  });

  test('cards with a map pin show "On the map"', async ({ app }) => {
    for (const s of history) {
      await expect(app.card('history', s.id).locator('.chip')).toHaveCount(s.lat !== undefined ? 1 : 0);
    }
  });

  test('"Read more" shows the longer text and "Show less" hides it', async ({ app }) => {
    const { sheet } = app;
    await app.openStory('history', friary.id, friary.title);
    await expect(sheet.moreText).toBeHidden();

    await sheet.readMore.click();
    await expect(sheet.moreText).toBeVisible();
    await expect(sheet.readMore).toHaveAttribute('aria-expanded', 'true');
    await expect(sheet.readMore).toContainText('Show less');

    await sheet.readMore.click();
    await expect(sheet.moreText).toBeHidden();
    await expect(sheet.readMore).toHaveAttribute('aria-expanded', 'false');
    await expect(sheet.readMore).toContainText('Read more');
  });

  test('green word → meaning → Back returns to the same story with "Read more" still open', async ({ app }) => {
    const { sheet } = app;
    await app.openStory('history', friary.id, friary.title);
    await sheet.readMore.click();

    await sheet.word('friary').click();
    await sheet.expectOpen('friary');
    await expect(sheet.meaning).toHaveText('a home for a group of monks (friars)');
    await expect(sheet.ukrainian).toContainText('монастир');
    await expect(sheet.backButton).toBeVisible();

    await sheet.backButton.click();
    await sheet.expectOpen(friary.title);
    await expect(sheet.moreText).toBeVisible();
    await expect(sheet.backButton).toHaveCount(0);
  });

  test('a word opened from a word sheet example does not stack Back buttons', async ({ app }) => {
    const { sheet } = app;
    await app.openStory('history', friary.id, friary.title);
    await sheet.word('friary').click();
    await sheet.backButton.click();
    await sheet.word('friary').click();
    await expect(sheet.backButton).toHaveCount(1);
  });

  test('"Show on map" closes the sheet and opens the pin pop-up', async ({ app, page }) => {
    await app.openStory('history', friary.id, friary.title);
    await app.sheet.showOnMap.click();

    await app.sheet.expectClosed();
    await expect(app.panel('map')).toBeVisible();
    await expect(page).toHaveURL(/#map$/);
    await expect(app.popup).toContainText(friary.title);
  });

  test('"Where is this from?" lists the sources as new-tab links', async ({ app }) => {
    await app.openStory('history', friary.id, friary.title);
    await app.sheet.sources.locator('summary').click();
    const links = app.sheet.sources.locator('a');
    await expect(links).toHaveCount(friary.sources.length);
    for (const [i, src] of friary.sources.entries()) {
      await expect(links.nth(i)).toHaveAttribute('href', src.url);
      await expect(links.nth(i)).toHaveAttribute('target', '_blank');
      await expect(links.nth(i)).toHaveAttribute('rel', /noopener/);
    }
  });
});

test.describe('Closing the sheet', () => {
  test.beforeEach(async ({ app }) => {
    await app.open('history');
    await app.openStory('history', friary.id, friary.title);
  });

  test('with ✕', async ({ app }) => {
    await app.sheet.close();
  });

  test('with the Escape key', async ({ app, page }) => {
    await page.keyboard.press('Escape');
    await app.sheet.expectClosed();
  });

  test('by tapping the dark backdrop', async ({ app }) => {
    await app.sheet.backdrop.click({ position: { x: 20, y: 20 } });
    await app.sheet.expectClosed();
  });

  test('from a word sheet, ✕ closes everything (not only the word)', async ({ app }) => {
    await app.sheet.word('friary').click();
    await app.sheet.close();
    await app.card('history', 'oconnell-monument').click();
    await expect(app.sheet.backButton).toHaveCount(0);
  });
});
