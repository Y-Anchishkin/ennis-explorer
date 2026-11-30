import { test, expect } from '../fixtures';

// The installable app (PWA) and offline mode. Needs the service worker, so it is on here.
test.use({ serviceWorkers: 'allow' });

test('the web app manifest is valid for installing', async ({ page, request }) => {
  await page.goto('/');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(href).toBeTruthy();

  const manifest = await (await request.get(href!)).json();
  expect(manifest).toMatchObject({ name: 'Ennis Explorer', short_name: 'Ennis', display: 'standalone', lang: 'en' });
  const sizes = manifest.icons.map((i: { sizes: string }) => i.sizes);
  expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']));
  expect(manifest.icons.some((i: { purpose?: string }) => i.purpose === 'maskable')).toBe(true);

  for (const icon of manifest.icons) {
    const res = await request.get(icon.src);
    expect(res.status(), icon.src).toBe(200);
    expect(res.headers()['content-type']).toContain('image/png');
  }
});

test.describe('offline', () => {
  // Offline, the browser logs failed network requests. These are expected here.
  test.use({ allowedConsoleErrors: [/Failed to load resource|net::ERR_INTERNET_DISCONNECTED|ERR_FAILED/] });

  test('after one online visit, stories, words and safety work offline @smoke', async ({ app, page, context }) => {
    await app.seedStorage({});
    await page.goto('/#history');
    // All app files are cached once the service worker controls the page
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 30_000 });

    await context.setOffline(true);
    await page.reload();
    await expect(app.offlineBanner).toBeVisible();
    await expect(app.panel('history').locator('.card')).toHaveCount(11);

    await app.openStory('history', 'ennis-friary', 'Ennis Friary');
    await app.sheet.word('friary').click();
    await expect(app.sheet.meaning).toBeVisible();
    await app.sheet.close();

    await app.goTo('safety');
    await expect(app.panel('safety').locator('a.em-call[href="tel:112"]')).toBeVisible();

    await context.setOffline(false);
    await expect(app.offlineBanner).toBeHidden();
  });
});
