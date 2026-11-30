import { readFileSync, readdirSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { test, expect, bug } from '../fixtures';
import { tapArea } from './helpers';
import type { Tab } from '../pages/app.page';

// Tests for the bugs the owner approved on 30 Nov 2026
// (docs/2026-11-29-exploratory-test-report.md). They failed on v1 and pass since the v2 fixes.
// B4 still has a bug('…') marker: it waits for the owner's decision on the new source link.

// ---------- B1: tap targets ----------
const MIN = 44; // CLAUDE.md rule 8
const MIN_INLINE_WORD = 36; // owner decision: green words inside sentences get about 36–40 px

type Target = { name: string; tab: Tab; min: number; chromiumOnly?: string; prepare?: (page: Page) => Promise<void>; selector: string };

const friaryPopup = async (page: Page) => {
  await page.locator('#map .leaflet-marker-icon[title="Ennis Friary"]').click();
  await expect(page.locator('.leaflet-popup')).toBeVisible();
  // Leaflet pans the map so the pop-up sits below the layer buttons; wait until it is there
  await expect
    .poll(async () => (await page.locator('.leaflet-popup-close-button').boundingBox())?.y ?? 0)
    .toBeGreaterThan(110);
};
const openSources = async (page: Page) => {
  await page.locator('#tab-safety .sources > summary').first().click();
};
const friaryStory = async (page: Page) => {
  await page.locator('#tab-history [data-id="ennis-friary"]').click();
};

const TARGETS: Target[] = [
  { name: 'Aa button', tab: 'map', min: MIN, selector: '#btn-text' },
  { name: 'УКР button', tab: 'map', min: MIN, selector: '#btn-uk' },
  { name: 'layer chip', tab: 'map', min: MIN, selector: '[data-layer-toggle="history"]' },
  { name: 'map zoom +', tab: 'map', min: MIN, selector: '.leaflet-control-zoom-in' },
  { name: 'map pin', tab: 'map', min: MIN, chromiumOnly: 'WebKit hit-tests the rotated pin shape differently', selector: '#map .leaflet-marker-icon[title="Ennis Friary"]' },
  { name: 'pop-up ✕', tab: 'map', min: MIN, prepare: friaryPopup, selector: '.leaflet-popup-close-button' },
  { name: 'small button (🗺️ Map)', tab: 'safety', min: MIN, selector: '#tab-safety .btn-small >> nth=0' },
  { name: '📞 phone link', tab: 'safety', min: MIN, selector: '#tab-safety a.tel >> nth=0' },
  { name: '"Where is this from?"', tab: 'safety', min: MIN, selector: '#tab-safety .sources > summary >> nth=0' },
  { name: 'source link (I7)', tab: 'safety', min: MIN, prepare: openSources, selector: '#tab-safety .sources a >> nth=0' },
  { name: 'green word in a story', tab: 'history', min: MIN_INLINE_WORD, prepare: friaryStory, selector: '#sheet-body .story .word >> nth=0' },
];

test.describe('B1: tap targets are big enough', () => {
  for (const t of TARGETS) {
    test(`${t.name} is at least ${t.min} px tall`, async ({ app, page, browserName }) => {
      test.skip(!!t.chromiumOnly && browserName === 'webkit', t.chromiumOnly);
      await app.open(t.tab);
      await t.prepare?.(page);
      const area = await tapArea(page.locator(t.selector));
      expect(area.height, `${t.name}: tap area height`).toBeGreaterThanOrEqual(t.min);
      // Words inside a sentence only need 24 px wide (WCAG 2.5.8); everything else needs the full size
      expect(area.width, `${t.name}: tap area width`).toBeGreaterThanOrEqual(t.min === MIN ? MIN : 24);
    });
  }
});

// ---------- B2: focus stays in the open sheet ----------
test('B2: Tab key keeps focus inside the open sheet', async ({ app, page, browserName }) => {
  test.skip(browserName === 'webkit', 'Safari moves Tab focus only to form fields by default');
  await app.open('history');
  await friaryStory(page);
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press('Tab');
    const inside = await page.evaluate(() => !!document.activeElement?.closest('#sheet'));
    expect(inside, `focus left the sheet after ${i + 1} Tab presses`).toBe(true);
  }
});

// ---------- B3: focus is not lost ----------
// We use the keyboard (focus + Enter) because that is how screen reader and keyboard users act.
test.describe('B3: focus is not lost', () => {
  test('after "‹ Back", focus returns to the word that was opened', async ({ app, page }) => {
    await app.open('history');
    await friaryStory(page);
    await app.sheet.body.locator('.story .word[data-word="friary"]').first().focus();
    await page.keyboard.press('Enter');
    await page.locator('#sheet-back').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#sheet-title')).toHaveText('Ennis Friary');
    await expect(app.sheet.body.locator('.story .word[data-word="friary"]').first()).toBeFocused();
  });

  test('after "Save word", focus stays on the button', async ({ app, page }) => {
    await app.open('words');
    await page.locator('#tab-words .today-word').click();
    const save = app.sheet.body.locator('[data-save-word]');
    await save.focus();
    await page.keyboard.press('Enter');
    await expect(save).toHaveAttribute('aria-pressed', 'true');
    await expect(save).toBeFocused();
  });

  test('after flipping a flash card, focus stays on the card', async ({ app, page }) => {
    await app.open('words');
    await page.locator('#btn-practice').click();
    await page.locator('#flash').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#flash .flash-uk')).toBeVisible();
    await expect(page.locator('#flash')).toBeFocused();
  });

  test('after closing the welcome, focus goes to the current tab button', async ({ app, page }) => {
    await page.goto('/');
    await page.locator('#sheet-close-2').focus();
    await page.keyboard.press('Enter');
    await expect(app.sheet.root).toBeHidden();
    await expect(page.locator('#nav [data-tab="map"]')).toBeFocused();
  });
});

// ---------- B4: broken source link ----------
test('B4: the broken Clare Council library link is replaced', async () => {
  bug('B4');
  const broken = 'taoiseach-simon-harris-officially-opens-clare-s-new-county-library-and-cultural-centre';
  const dir = 'src/content';
  const users = readdirSync(dir).filter((f) => readFileSync(`${dir}/${f}`, 'utf8').includes(broken));
  expect(users, 'files that still use the broken link').toEqual([]);
});

// ---------- B5: "Read more" in a pop-up opens the story only once ----------
test('B5: pop-up "Read more" draws the story once, also after re-opening', async ({ app, page }) => {
  await app.open('map');
  await page.evaluate(() => {
    const w = window as unknown as { renders: number };
    w.renders = 0;
    new MutationObserver((records) => (w.renders += records.length)).observe(document.querySelector('#sheet-body')!, {
      childList: true,
    });
  });
  const renders = () => page.evaluate(() => (window as unknown as { renders: number }).renders);
  const pin = page.locator('#map .leaflet-marker-icon[title="Ennis Friary"]');

  for (let round = 1; round <= 2; round++) {
    await pin.click();
    await page.evaluate(() => ((window as unknown as { renders: number }).renders = 0));
    await page.locator('.leaflet-popup [data-open]').click();
    await expect(page.locator('#sheet-title')).toHaveText('Ennis Friary');
    expect(await renders(), `round ${round}: times the story was drawn`).toBe(1);
    await page.locator('#sheet-close').click();
    // dispatchEvent: on a small screen the "›" layers button can cover the pop-up ✕
    await page.locator('.leaflet-popup-close-button').dispatchEvent('click');
  }
});

// ---------- B6: lang="uk" in map pop-ups ----------
test('B6: Ukrainian title in a map pop-up has lang="uk"', async ({ app, page }) => {
  await app.open('map');
  await friaryPopup(page);
  await expect(page.locator('.leaflet-popup .uk-hint')).toHaveAttribute('lang', 'uk');
});

// ---------- B7: УКР off hides the remaining Ukrainian help ----------
test.describe('B7: УКР off hides Ukrainian help, but keeps word translations', () => {
  test('welcome button hides "Почнімо!"', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('ennis-explorer:showUk', 'false'));
    await page.goto('/');
    await expect(page.locator('#sheet-close-2')).toBeVisible();
    await expect(page.locator('#sheet-close-2 [lang="uk"]')).toBeHidden();
  });

  test('Practice hides the Ukrainian hint, but the card back keeps the translation', async ({ app, page }) => {
    await app.open('words');
    await page.locator('#btn-uk').click();
    await page.locator('#btn-practice').click();
    await expect(page.locator('#flash [lang="uk"]')).toBeHidden();
    await page.locator('#flash').click();
    await expect(page.locator('#flash .flash-uk')).toBeVisible();
  });
});
