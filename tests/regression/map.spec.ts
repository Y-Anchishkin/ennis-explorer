import { test, expect } from '../fixtures';
import { DEFAULT_LAYERS, LAYER_IDS, PINS_PER_LAYER, history } from '../data/content';

// v1 behaviour of the map. We check pins, pop-ups and buttons, never the map pictures (tiles).

const defaultPins = DEFAULT_LAYERS.reduce((n, id) => n + PINS_PER_LAYER[id], 0);
const friary = history.find((s) => s.id === 'ennis-friary')!;

test.describe('Map', () => {
  test.beforeEach(async ({ app }) => {
    await app.open('map');
  });

  test(`shows ${defaultPins} pins by default (History + Help) @smoke`, async ({ app }) => {
    await expect(app.pins).toHaveCount(defaultPins);
    for (const id of LAYER_IDS) {
      await expect(app.layerChip(id)).toHaveAttribute('aria-pressed', String(DEFAULT_LAYERS.includes(id)));
    }
  });

  // Data-driven: each layer on its own shows exactly its pins
  for (const id of LAYER_IDS) {
    test(`layer "${id}" alone shows ${PINS_PER_LAYER[id]} pins`, async ({ app }) => {
      for (const other of LAYER_IDS) await app.setLayer(other, other === id);
      await expect(app.pins).toHaveCount(PINS_PER_LAYER[id]);
    });
  }

  test('all layers on shows every pin', async ({ app }) => {
    for (const id of LAYER_IDS) await app.setLayer(id, true);
    const all = LAYER_IDS.reduce((n, id) => n + PINS_PER_LAYER[id], 0);
    await expect(app.pins).toHaveCount(all);
  });

  test('pin → pop-up → "Read more" opens the story', async ({ app }) => {
    await app.pin(friary.title).click();
    await expect(app.popup).toContainText(friary.title);
    await app.popup.locator('[data-open]').click();
    await app.sheet.expectOpen(friary.title);
  });

  test('layer choice is remembered after reload', async ({ app, page }) => {
    await app.setLayer('pharmacy', true);
    await app.setLayer('history', false);
    const expected = defaultPins - PINS_PER_LAYER.history + PINS_PER_LAYER.pharmacy;
    await expect(app.pins).toHaveCount(expected);

    await page.reload();
    await expect(app.pins).toHaveCount(expected);
    await expect(app.layerChip('pharmacy')).toHaveAttribute('aria-pressed', 'true');
    await expect(app.layerChip('history')).toHaveAttribute('aria-pressed', 'false');
  });

  test('pharmacy pop-up has a Directions link to OpenStreetMap', async ({ app }) => {
    await app.setLayer('history', false);
    await app.setLayer('help', false);
    await app.setLayer('pharmacy', true);
    // dispatchEvent: the first pin may be outside the visible part of the map
    await app.pins.first().dispatchEvent('click');
    const directions = app.popup.getByRole('link', { name: /Directions/ });
    await expect(directions).toHaveAttribute('href', /^https:\/\/www\.openstreetmap\.org\/directions\?to=/);
    await expect(directions).toHaveAttribute('target', '_blank');
  });

  test('defibrillator pop-up says to call 112 first', async ({ app }) => {
    for (const id of LAYER_IDS) await app.setLayer(id, id === 'aed');
    await app.pins.first().dispatchEvent('click'); // the pin may be outside the visible map
    await expect(app.popup).toContainText('call 112 first');
  });
});

test.describe('"Where am I?"', () => {
  test('in Ennis: shows the blue dot and no warning', async ({ app, context }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 52.8445, longitude: -8.983 });
    await app.open('map');
    await app.locateButton.click();
    await expect(app.page.locator('#map path.leaflet-interactive')).toHaveCount(1);
    await expect(app.toast).toBeHidden();
  });

  test('far from Ennis: shows a message', async ({ app, context }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 53.3498, longitude: -6.2603 }); // Dublin
    await app.open('map');
    await app.locateButton.click();
    await expect(app.toast).toContainText('You are not in Ennis now');
  });

  test('location not allowed: explains how to allow it', async ({ app, context, browserName }) => {
    test.skip(browserName === 'webkit', 'Playwright WebKit cannot simulate a denied location prompt');
    await context.clearPermissions();
    await app.open('map');
    await app.locateButton.click();
    await expect(app.toast).toContainText('Allow location');
  });
});
