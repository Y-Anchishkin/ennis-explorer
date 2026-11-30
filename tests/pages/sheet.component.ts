import { expect, type Locator, type Page } from '@playwright/test';

/** The bottom sheet: stories, word meanings, practice cards and the welcome. */
export class Sheet {
  readonly root: Locator;
  readonly body: Locator;
  readonly title: Locator;
  readonly closeButton: Locator;
  readonly backButton: Locator;
  readonly backdrop: Locator;
  readonly readMore: Locator;
  readonly moreText: Locator;
  readonly showOnMap: Locator;
  readonly sources: Locator;
  readonly words: Locator;
  // Word sheet
  readonly meaning: Locator;
  readonly ukrainian: Locator;
  readonly saveWord: Locator;
  // Practice
  readonly flashcard: Locator;
  readonly flashNext: Locator;

  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
    this.root = page.locator('#sheet');
    this.body = page.locator('#sheet-body');
    this.title = page.locator('#sheet-title');
    this.closeButton = page.locator('#sheet-close');
    this.backButton = page.locator('#sheet-back');
    this.backdrop = page.locator('.sheet-backdrop');
    this.readMore = this.body.locator('[data-more]');
    this.moreText = this.body.locator('.story.more');
    this.showOnMap = this.body.locator('[data-show-map]');
    this.sources = this.body.locator('.sources');
    this.words = this.body.locator('.word');
    this.meaning = this.body.locator('.meaning');
    this.ukrainian = this.body.locator('.uk-big');
    this.saveWord = this.body.locator('[data-save-word]');
    this.flashcard = page.locator('#flash');
    this.flashNext = page.locator('#flash-next');
  }

  async expectOpen(title?: string | RegExp) {
    await expect(this.root).toBeVisible();
    if (title !== undefined) await expect(this.title).toHaveText(title);
  }

  async expectClosed() {
    await expect(this.root).toBeHidden();
  }

  async close() {
    await this.closeButton.click();
    await this.expectClosed();
  }

  /** The green word button for a glossary word (data-word holds the base form). */
  word(en: string): Locator {
    return this.body.locator(`.word[data-word="${en}"]`).first();
  }

  /** The scroll position of the sheet. */
  scrollTop(): Promise<number> {
    return this.page.locator('.sheet').evaluate((el) => el.scrollTop);
  }
}
