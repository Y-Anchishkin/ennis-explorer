import { test as base, expect, type Page } from '@playwright/test';
import { App } from './pages/app.page';

// Shared test setup:
// 1. Map tiles are never downloaded. That's faster, works without internet and respects
//    the OSM tile policy. We never assert on tiles.
// 2. Each test gets a new browser context, so localStorage starts empty.
// 3. Any JavaScript error or console error fails the test (a "console guard").
// 4. `app` is the page object (tests/pages/app.page.ts).

const EMPTY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

type Options = { allowedConsoleErrors: RegExp[] };
type Fixtures = { app: App };

export const test = base.extend<Options & Fixtures>({
  allowedConsoleErrors: [[], { option: true }],

  page: async ({ page, allowedConsoleErrors }, use, testInfo) => {
    await page.route('https://tile.openstreetmap.org/**', (route) =>
      route.fulfill({ status: 200, contentType: 'image/png', body: EMPTY_PNG }),
    );

    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(`Uncaught: ${e.message}`));
    page.on('console', (msg) => {
      if (msg.type() !== 'error') return;
      const text = msg.text();
      if (!allowedConsoleErrors.some((re) => re.test(text))) errors.push(`console.error: ${text}`);
    });

    await use(page);

    // A test that already failed keeps its own error message.
    if (testInfo.status === testInfo.expectedStatus) {
      expect(errors, 'JavaScript errors on the page').toEqual([]);
    }
  },

  app: async ({ page }, use) => {
    await use(new App(page));
  },
});

export { expect };

/**
 * Marks a test for a known v1 bug that we plan to fix in v2.
 * Now: the test is expected to FAIL (Playwright counts it as passed while it fails).
 * After the fix: Playwright says "Expected to fail, but passed" → remove the bug() line.
 * To see the real failure messages, run with EXPECT_FIXED=1.
 */
export function bug(id: string): void {
  test.fail(!process.env.EXPECT_FIXED, `Known v1 bug ${id}, planned for v2`);
}

/** Replaces the phone's voice with a recorder, so tests can check what would be read aloud. */
export async function recordSpeech(page: Page): Promise<() => Promise<{ text: string; lang: string; rate: number }[]>> {
  await page.addInitScript(() => {
    const w = window as unknown as { spoken: { text: string; lang: string; rate: number }[] };
    w.spoken = [];
    if (!('speechSynthesis' in window)) return;
    // defineProperty on the prototype works in Chromium and WebKit (plain assignment does not in WebKit)
    Object.defineProperty(SpeechSynthesis.prototype, 'speak', {
      configurable: true,
      value: (u: SpeechSynthesisUtterance) => {
        w.spoken.push({ text: u.text, lang: u.lang, rate: u.rate });
      },
    });
  });
  return () => page.evaluate(() => (window as unknown as { spoken: { text: string; lang: string; rate: number }[] }).spoken);
}
