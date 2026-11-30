import { test, expect, bug } from '../fixtures';
import { tapArea } from './helpers';

// Tests for the improvement ideas the owner approved on 30 Nov 2026.
// They FAIL on v1 on purpose (marked with bug('…')).

test('I1: the phone Back button closes the open story and stays in the app', async ({ app, page }) => {
  bug('I1');
  await app.open('history');
  await page.locator('#tab-history [data-id="ennis-friary"]').click();
  await expect(app.sheet.root).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(/#history$/);
  await expect(app.sheet.root).toBeHidden();
  await expect(page.locator('#tab-history')).toBeVisible();
});

test('I2: "‹ Back" from a word returns to the same place in the story', async ({ app, page }) => {
  bug('I2');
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

// I3 (show that more layer chips exist): the test is written together with the fix,
// because it depends on the design we choose (fade + arrow, or two rows).
test.fixme('I3: the person can see that more layer chips exist', async () => {});

test('I4: after "Show defibrillators", the active layer chip is on screen', async ({ app, page }) => {
  bug('I4');
  await app.open('safety');
  await page.locator('#tab-safety [data-layer-on="aed"]').click();
  const chip = page.locator('[data-layer-toggle="aed"]');
  await expect(chip).toHaveAttribute('aria-pressed', 'true');
  await expect(chip).toBeInViewport();
});

test('I5: Practice with only 1 saved word offers to practise all words', async ({ app, page }) => {
  bug('I5');
  await page.addInitScript(() => localStorage.setItem('ennis-explorer:savedWords', JSON.stringify(['friary'])));
  await app.open('words');
  await page.locator('#btn-practice').click();
  await expect(app.sheet.body.getByRole('button', { name: /all words/i })).toBeVisible();
});

test('I6: the phone number in a map pop-up is a big button', async ({ app, page }) => {
  bug('I6');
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
  bug('I8');
  await page.goto('/');
  await expect(page.locator('meta[name="mobile-web-app-capable"]')).toHaveAttribute('content', 'yes');
});
