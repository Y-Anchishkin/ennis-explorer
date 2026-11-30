import { test, expect } from '../fixtures';
import { tapArea } from './helpers';

// Tests for the improvement ideas the owner approved on 30 Nov 2026.
// They failed on v1 and pass since the v2 fixes (30 Nov 2026).

test('I1: the phone Back button closes the open story and stays in the app', async ({ app, page }) => {
  await app.open('history');
  await page.locator('#tab-history [data-id="ennis-friary"]').click();
  await expect(app.sheet.root).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(/#history$/);
  await expect(app.sheet.root).toBeHidden();
  await expect(page.locator('#tab-history')).toBeVisible();
});

test('I2: "‹ Back" from a word returns to the same place in the story', async ({ app, page }) => {
  await app.open('history');
  await page.locator('#tab-history [data-id="ennis-friary"]').click();
  await app.sheet.body.locator('[data-more]').click();

  const word = app.sheet.body.locator('.story.more .word').last();
  await word.scrollIntoViewIfNeeded();
  const scrollTop = () => page.locator('.sheet').evaluate((el) => el.scrollTop);
  const before = await scrollTop();
  expect(before, 'the story must be scrolled for this test to mean something').toBeGreaterThan(0);

  await word.click();
  await page.locator('#sheet-back').click();
  await expect(page.locator('#sheet-title')).toHaveText('Ennis Friary');
  await expect.poll(scrollTop).toBeGreaterThanOrEqual(before - 5);
  await expect.poll(scrollTop).toBeLessThanOrEqual(before + 5);
});

test('I3: a "›" button shows that more layer chips exist, and scrolls to them', async ({ app, page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // instant scrolling, so each tap finishes at once
  await app.open('map');
  const more = page.getByRole('button', { name: 'More map layers' });
  const lastChip = app.layerChip('shops');
  await expect(more).toBeVisible();
  await expect(lastChip).not.toBeInViewport({ ratio: 0.9 });

  // Tap "›" until the last chip is visible; then the button hides itself
  for (let i = 0; i < 6 && (await more.isVisible()); i++) {
    await more.click();
    // let the app react to the scroll (it may hide the button) before we look again
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  }
  await expect(lastChip).toBeInViewport();
  await expect(more).toBeHidden();
});

test('I4: after "Show defibrillators", the active layer chip is on screen', async ({ app, page }) => {
  await app.open('safety');
  await page.locator('#tab-safety [data-layer-on="aed"]').click();
  const chip = page.locator('[data-layer-toggle="aed"]');
  await expect(chip).toHaveAttribute('aria-pressed', 'true');
  await expect(chip).toBeInViewport();
});

test('I5: Practice with only 1 saved word offers to practise all words', async ({ app, page }) => {
  await page.addInitScript(() => localStorage.setItem('ennis-explorer:savedWords', JSON.stringify(['friary'])));
  await app.open('words');
  await page.locator('#btn-practice').click();
  await expect(app.sheet.body.getByRole('button', { name: /all words/i })).toBeVisible();
});

test('I6: the phone number in a map pop-up is a big button', async ({ app, page }) => {
  // Open the Garda Station pop-up through Safety → 🗺️ Map (it centres the pin)
  await app.open('safety');
  await page.locator('#tab-safety [data-show-map="help"][data-id="garda"]').click();
  const phone = page.locator('.leaflet-popup a[href^="tel:"]');
  await expect(phone).toBeVisible();
  const area = await tapArea(phone);
  expect(area.height).toBeGreaterThanOrEqual(44);
});

// I7 is covered by the B1 tests for "Where is this from?" and source links.

test('I8: the page has the mobile-web-app-capable meta tag', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('meta[name="mobile-web-app-capable"]')).toHaveAttribute('content', 'yes');
});
