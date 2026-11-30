import { test, expect } from '../fixtures';
import { guides, safety, services } from '../data/content';

// v1 behaviour of the Safety and "New here" tabs.

test.describe('Safety tab', () => {
  test.beforeEach(async ({ app }) => {
    await app.open('safety');
  });

  test('emergency numbers are big call buttons @smoke', async ({ app }) => {
    const calls = app.panel('safety').locator('a.em-call');
    await expect(calls).toHaveCount(safety.emergency.numbers.length);
    for (const n of safety.emergency.numbers) {
      await expect(app.panel('safety').locator(`a.em-call[href="tel:${n}"]`)).toBeVisible();
    }
  });

  test('every help place is listed with its phone link', async ({ app }) => {
    const panel = app.panel('safety');
    for (const place of [...safety.helpPlaces, ...safety.noPinHelp]) {
      const card = panel.locator('.card', { has: app.page.locator('.card-title', { hasText: place.title }) });
      await expect(card).toHaveCount(1);
      if (place.phone) {
        await expect(card.locator('a.tel')).toHaveAttribute('href', `tel:${place.phone.replace(/\s/g, '')}`);
      }
    }
  });

  test('"Good to know" notes show their date and sources', async ({ app }) => {
    const notes = app.panel('safety').locator('.card-note');
    await expect(notes).toHaveCount(safety.notes.length);
    for (const [i, note] of safety.notes.entries()) {
      await expect(notes.nth(i).locator('.chip')).toHaveText(note.date);
      await expect(notes.nth(i).locator('.sources a')).toHaveCount(note.sources.length);
    }
  });

  test('help place "🗺️ Map" opens its pin on the map', async ({ app }) => {
    const place = safety.helpPlaces[0];
    await app.panel('safety').locator(`[data-show-map="help"][data-id="${place.id}"]`).click();
    await expect(app.panel('map')).toBeVisible();
    await expect(app.popup).toContainText(place.title);
  });

  test('pharmacy and defibrillator counts match the data', async ({ app }) => {
    await expect(app.panel('safety')).toContainText(
      `There are ${services.pharmacies.length} pharmacies and ${services.defibrillators.length} public defibrillators`,
    );
  });

  test('"Show defibrillators" turns on the layer and opens the map', async ({ app }) => {
    await app.panel('safety').locator('[data-layer-on="aed"]').click();
    await expect(app.panel('map')).toBeVisible();
    await expect(app.layerChip('aed')).toHaveAttribute('aria-pressed', 'true');
  });

  test(`shows all ${safety.tips.length} safety tips`, async ({ app }) => {
    await expect(app.panel('safety').locator('ul.tips > li')).toHaveCount(safety.tips.length);
  });

  test('no "dangerous area" wording (content rule 6)', async ({ app }) => {
    await expect(app.panel('safety')).not.toContainText(/dangerous area|red zone/i);
  });
});

test.describe('New here tab', () => {
  test.beforeEach(async ({ app }) => {
    await app.open('new');
  });

  test(`shows ${guides.length} guides plus "Put this app on your phone"`, async ({ app }) => {
    const titles = app.panel('new').locator('details.guide > summary .card-title');
    await expect(titles).toHaveText([...guides.map((g) => g.title), 'Put this app on your phone']);
  });

  for (const guide of guides) {
    test(`guide "${guide.title}" opens with ${guide.points.length} points and sources`, async ({ app }) => {
      const details = app.panel('new').locator('details.guide', {
        has: app.page.locator(':scope > summary .card-title', { hasText: guide.title }),
      });
      await details.locator(':scope > summary').click();
      await expect(details).toHaveAttribute('open', '');
      await expect(details.locator(':scope > ul > li')).toHaveCount(guide.points.length);
      await expect(details.locator('.sources a')).toHaveCount(guide.sources.length);
      await expect(details).not.toContainText('[[');
    });
  }
});
