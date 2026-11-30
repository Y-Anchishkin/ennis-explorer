import { expect, type Locator, type Page } from '@playwright/test';
import { Sheet } from './sheet.component';
import type { LayerId } from '../data/content';

export type Tab = 'map' | 'history' | 'changes' | 'safety' | 'new' | 'words';
export const TABS: Tab[] = ['map', 'history', 'changes', 'safety', 'new', 'words'];

/**
 * Page object for the whole app (it is a single page with tabs).
 * Tests talk to the app through these methods, so a change in the HTML
 * means one fix here instead of many fixes in the tests.
 */
export class App {
  readonly sheet: Sheet;
  readonly textButton: Locator;
  readonly ukButton: Locator;
  readonly offlineBanner: Locator;
  readonly toast: Locator;
  readonly nav: Locator;
  readonly pins: Locator;
  readonly popup: Locator;
  readonly locateButton: Locator;
  readonly centreButton: Locator;
  readonly practiceButton: Locator;

  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
    this.sheet = new Sheet(page);
    this.textButton = page.locator('#btn-text');
    this.ukButton = page.locator('#btn-uk');
    this.offlineBanner = page.locator('#offline');
    this.toast = page.locator('#toast');
    this.nav = page.locator('#nav');
    this.pins = page.locator('#map .leaflet-marker-icon');
    this.popup = page.locator('.leaflet-popup');
    this.locateButton = page.locator('#btn-locate');
    this.centreButton = page.locator('#btn-centre');
    this.practiceButton = page.locator('#btn-practice');
  }

  // ---------- Opening the app ----------

  /** First visit: opens the app on a tab and closes the welcome sheet. */
  async open(tab: Tab = 'map') {
    await this.page.goto(`/#${tab}`);
    await this.sheet.expectOpen(/Welcome to Ennis/);
    await this.page.locator('#sheet-close-2').click();
    await this.sheet.expectClosed();
    await expect(this.panel(tab)).toBeVisible();
  }

  /** Sets saved settings before the app loads (the welcome is marked as seen). */
  async seedStorage(values: Record<string, unknown>) {
    await this.page.addInitScript((v) => {
      for (const [k, val] of Object.entries(v)) localStorage.setItem(`ennis-explorer:${k}`, JSON.stringify(val));
    }, { welcomed: true, ...values });
  }

  // ---------- Tabs ----------

  tabButton(tab: Tab): Locator {
    return this.nav.locator(`[data-tab="${tab}"]`);
  }

  panel(tab: Tab): Locator {
    return this.page.locator(`#tab-${tab}`);
  }

  async goTo(tab: Tab) {
    await this.tabButton(tab).click();
    await expect(this.panel(tab)).toBeVisible();
  }

  // ---------- Stories ----------

  /** A story card on a tab. Scoped to the tab, because map pop-ups have the same buttons. */
  card(tab: 'history' | 'changes', id: string): Locator {
    return this.panel(tab).locator(`[data-open][data-id="${id}"]`);
  }

  async openStory(tab: 'history' | 'changes', id: string, title: string) {
    await this.card(tab, id).click();
    await this.sheet.expectOpen(title);
  }

  // ---------- Map ----------

  pin(title: string): Locator {
    return this.page.locator(`#map .leaflet-marker-icon[title="${title}"]`);
  }

  layerChip(id: LayerId): Locator {
    return this.page.locator(`[data-layer-toggle="${id}"]`);
  }

  async setLayer(id: LayerId, on: boolean) {
    const chip = this.layerChip(id);
    if ((await chip.getAttribute('aria-pressed')) !== String(on)) await chip.click();
    await expect(chip).toHaveAttribute('aria-pressed', String(on));
  }

  // ---------- Settings ----------

  async setUkrainian(on: boolean) {
    if ((await this.ukButton.getAttribute('aria-pressed')) !== String(on)) await this.ukButton.click();
    await expect(this.ukButton).toHaveAttribute('aria-pressed', String(on));
  }

  /** How many pixels the page scrolls sideways (should be 0 on a phone). */
  sidewaysOverflow(): Promise<number> {
    return this.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  }
}
