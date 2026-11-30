import { test, expect } from '../fixtures';
import { TABS } from '../pages/app.page';

// v1 behaviour of the welcome sheet, the Aa / УКР buttons and tab links.

test('welcome shows on the first visit only @smoke', async ({ app, page }) => {
  await app.open('map');
  await page.reload();
  await expect(app.panel('map')).toBeVisible();
  await app.sheet.expectClosed();
});

test('welcome explains the main features', async ({ app, page }) => {
  await page.goto('/');
  await app.sheet.expectOpen(/Welcome to Ennis/);
  for (const text of ['Map', 'History', 'green word', 'Listen', 'Aa', 'УКР']) {
    await expect(app.sheet.body).toContainText(text);
  }
});

test.describe('УКР button', () => {
  test('hides Ukrainian help on tabs, nav and map pop-ups, and is remembered', async ({ app, page }) => {
    await app.open('history');
    const ukTitle = app.panel('history').locator('.uk-hint').first();
    await expect(ukTitle).toBeVisible();

    await app.setUkrainian(false);
    await expect(ukTitle).toBeHidden();
    await expect(app.nav.locator('.nav-uk').first()).toBeHidden();

    await app.goTo('map');
    await app.pin('Ennis Friary').click();
    await expect(app.popup.locator('.uk-hint')).toBeHidden();

    await page.reload();
    await expect(app.ukButton).toHaveAttribute('aria-pressed', 'false');
    await expect(app.nav.locator('.nav-uk').first()).toBeHidden();

    await app.setUkrainian(true);
    await expect(app.nav.locator('.nav-uk').first()).toBeVisible();
  });

  test('Ukrainian text is marked with lang="uk" on the tabs', async ({ app }) => {
    await app.open('history');
    const ukHints = app.page.locator('main .uk-hint, main .uk-hint-inline, #nav .nav-uk');
    const missing = await ukHints.evaluateAll((els) => els.filter((e) => e.getAttribute('lang') !== 'uk').length);
    expect(missing).toBe(0);
  });
});

test.describe('Aa button', () => {
  test('makes text bigger, is remembered, and no tab scrolls sideways', async ({ app, page }) => {
    await app.open('map');
    const fontSize = () => page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize));
    const before = await fontSize();
    await app.textButton.click();
    await expect(app.textButton).toHaveAttribute('aria-pressed', 'true');
    expect(await fontSize()).toBeGreaterThan(before);

    for (const tab of TABS) {
      await app.goTo(tab);
      expect(await app.sidewaysOverflow(), `sideways scroll on ${tab}`).toBeLessThanOrEqual(0);
    }

    await page.reload();
    await expect(app.textButton).toHaveAttribute('aria-pressed', 'true');
  });

  test('normal text: no tab scrolls sideways', async ({ app }) => {
    await app.open('map');
    for (const tab of TABS) {
      await app.goTo(tab);
      expect(await app.sidewaysOverflow(), `sideways scroll on ${tab}`).toBeLessThanOrEqual(0);
    }
  });
});

test.describe('Tabs and links', () => {
  for (const tab of TABS) {
    test(`#${tab} opens the ${tab} tab and marks it as current`, async ({ app, page }) => {
      await app.seedStorage({});
      await page.goto(`/#${tab}`);
      await expect(app.panel(tab)).toBeVisible();
      await expect(app.tabButton(tab)).toHaveAttribute('aria-current', 'page');
      for (const other of TABS.filter((t) => t !== tab)) await expect(app.panel(other)).toBeHidden();
    });
  }

  test('an unknown link opens the map', async ({ app, page }) => {
    await app.seedStorage({});
    await page.goto('/#nothing-here');
    await expect(app.panel('map')).toBeVisible();
  });

  test('tapping a tab updates the address', async ({ app, page }) => {
    await app.open('map');
    await app.goTo('safety');
    await expect(page).toHaveURL(/#safety$/);
  });
});
