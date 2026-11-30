import { defineConfig, devices } from '@playwright/test';

// Playwright Test settings for Ennis Explorer.
// The tests run against the real production build (`npm run build` + `npm run preview`),
// because the service worker (offline mode) only exists in the build.
const PORT = 4173;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI, // a forgotten test.only() fails CI
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list'], ['html', { open: 'on-failure' }]],

  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    // Most tests don't need the service worker. It can serve old cached files
    // and hide changes, so it is off by default. The offline test turns it on.
    serviceWorkers: 'block',
  },

  // Phone sizes: the app is made for phones.
  projects: [
    { name: 'android-chromium', use: { ...devices['Pixel 7'] } },
    { name: 'iphone-webkit', use: { ...devices['iPhone 14'] } },
  ],

  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
