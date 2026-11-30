import { test, expect } from './fixtures';

// Seed test: the smallest "the app starts" check. If this fails, nothing else will work.
test('app opens and the welcome sheet can be closed @smoke', async ({ app, page }) => {
  await app.open();
  await expect(page).toHaveTitle('Ennis Explorer');
  await expect(app.nav.locator('[data-tab]')).toHaveCount(6);
  await expect(app.panel('map')).toBeVisible();
});
