import { test, expect } from '../fixtures';
import { TABS } from '../pages/app.page';

// Basic accessibility checks that v1 already passes. The known gaps (B1, B2, B3, B6)
// are in tests/v2/.

test('the page language is English, and the skip link goes to the content', async ({ app, page, browserName }) => {
  await app.seedStorage({}); // no welcome sheet, so focus starts at the top of the page
  await page.goto('/#history');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  const skip = page.locator('a.skip');
  await expect(skip).toHaveAttribute('href', '#content');
  test.skip(browserName === 'webkit', 'Safari moves Tab focus only to form fields by default');
  await page.keyboard.press('Tab');
  await expect(skip).toBeFocused();
});

test('every button and link has a name a screen reader can read', async ({ app, page }) => {
  await app.open('map');
  for (const tab of TABS) {
    await app.goTo(tab);
    const nameless = await page.locator(`#tab-${tab} button:visible, #tab-${tab} a:visible, header button, #nav button`).evaluateAll(
      (els) => els.filter((e) => !(e.getAttribute('aria-label') || e.textContent?.trim())).map((e) => e.outerHTML.slice(0, 80)),
    );
    expect(nameless, `nameless controls on ${tab}`).toEqual([]);
  }
});

test('images have alt text', async ({ app, page }) => {
  await app.open('map');
  const noAlt = await page.locator('img').evaluateAll((els) =>
    els.filter((e) => !e.hasAttribute('alt') && !e.classList.contains('leaflet-tile')).length,
  );
  expect(noAlt).toBe(0);
});

test('the sheet is a labelled modal dialog', async ({ app }) => {
  await app.open('history');
  await app.openStory('history', 'ennis-friary', 'Ennis Friary');
  const dialog = app.page.getByRole('dialog', { name: 'Ennis Friary' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('aria-modal', 'true');
  await expect(app.sheet.closeButton).toBeFocused();
});

test('after closing a story, focus returns to the card that opened it', async ({ app }) => {
  await app.open('history');
  const card = app.card('history', 'ennis-friary');
  await card.focus();
  await app.page.keyboard.press('Enter');
  await app.sheet.expectOpen('Ennis Friary');
  await app.page.keyboard.press('Escape');
  await expect(card).toBeFocused();
});

test('toggle buttons say if they are on (aria-pressed)', async ({ app }) => {
  await app.open('map');
  await expect(app.textButton).toHaveAttribute('aria-pressed', /true|false/);
  await expect(app.ukButton).toHaveAttribute('aria-pressed', /true|false/);
  await expect(app.page.locator('[data-layer-toggle]:not([aria-pressed])')).toHaveCount(0);
});
