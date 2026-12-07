// The game played start to finish offline, and every main screen at 12 phone-to-desktop widths.
import { expect, test, type Page } from '@playwright/test';

const widths = [320, 360, 375, 390, 393, 412, 430, 768, 1024, 1280, 1440, 1920];

async function join(page: Page, world = 'Football & Sports') {
  await page.goto('ALTER.html');
  await page.evaluate(() => localStorage.setItem('alter.photos', 'off'));
  await page.reload();
  await page.fill('#name', 'Sam Test');
  await page.fill('#bio', 'A fictional sports writer');
  await page.click('#join button.primary');
  await page.locator('.worldcard', { hasText: world }).click();
  await expect(page.locator('#feed article').first()).toBeVisible();
}
const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const sheet = (page: Page) => page.locator('dialog[open]');
const go = (page: Page, path: string) => page.evaluate((p) => (location.hash = '#' + p), path);

for (const width of widths)
  test(`fits at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 840 });
    await page.goto('ALTER.html');
    expect(await fits(page)).toBe(true);
    await join(page);
    for (const path of [
      '/',
      '/explore',
      '/notifications',
      '/messages',
      '/progress',
      '/worlds',
      '/profile',
      '/bookmarks',
    ]) {
      await go(page, path);
      await expect(page.locator('.main header h3')).toBeVisible();
      expect(await fits(page), path + ' fits').toBe(true);
    }
  });

test('a whole day, offline', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1280, height: 900 });
  await join(page);

  // Post, outcome, next day.
  await page.click('.quick .grow');
  await page.fill('#publish textarea', 'Big match tomorrow #derby');
  await page.click('#publish button.primary');
  await expect(sheet(page).locator('.outcome')).toContainText('followers');
  await sheet(page).locator('.nextday').click();
  await expect(sheet(page).locator('.daycard h2')).toHaveText('Day 2');
  await sheet(page).locator('.primary.full').click();
  await expect(page.locator('#newpill')).toContainText('new posts');

  // Open a post and reply under it.
  await page.locator('#feed article .copy').first().click();
  await page.fill('#reply input', 'Great take');
  await page.click('#reply button');
  await expect(page.locator('.thread .comment', { hasText: 'Great take' }).first()).toBeVisible();
  await page.click('[data-a="back"]');

  // Follow a star from Explore, open their profile, message them.
  await go(page, '/explore');
  await page.fill('#search', 'Taylor Swift');
  await page.locator('#stars .account', { hasText: 'Taylor Swift' }).locator('.follow').click();
  await page.locator('#stars .account', { hasText: 'Taylor Swift' }).locator('.row').click();
  await expect(page.locator('.profile h2')).toContainText('Taylor Swift');
  await page.locator('.profile-actions .secondary').click();
  await page.fill('#dm input', 'Hi Taylor');
  await page.click('#dm button');
  await expect(page.locator('.history .bubble.mine').last()).toHaveText('Hi Taylor');

  // A sudden event and a chosen answer.
  await go(page, '/');
  await page.locator('.rail-actions button').nth(1).click();
  await sheet(page).locator('.option').first().click();
  await expect(sheet(page).locator('.outcome')).toBeVisible();
  await sheet(page).locator('header button').click();

  // Plan tomorrow, then let a day pass so it happens.
  await page.click('header .clock');
  await sheet(page).locator('.option', { hasText: 'Plan something' }).click();
  await page.fill('#what', 'Studio session');
  await page.click('#plan button.primary');
  await page.click('header .clock');
  await sheet(page).locator('.option', { hasText: 'Advance one day' }).click();
  await expect(sheet(page).locator('.outcome')).toBeVisible();
  await sheet(page).locator('header button').click();

  // A story from a followed star.
  const story = page.locator('.stories button').first();
  if (await story.count()) {
    await story.click();
    await expect(page.locator('dialog.story-viewer[open] .story strong')).not.toBeEmpty();
    await page.keyboard.press('Escape');
  }

  // Progress, Worlds, Arabic that survives a reload, and Undo of a deleted post.
  await go(page, '/progress');
  await expect(page.locator('.progress h2')).toBeVisible();
  await go(page, '/profile');
  await page.locator('article .more').first().click();
  await sheet(page).locator('.danger').click();
  await sheet(page).locator('.primary.danger').click();
  await page.locator('#toast .undo').click();
  await expect(page.locator('#toast')).toContainText('Post restored');
  await page.locator('nav.desktop-nav .settings').click();
  await sheet(page).locator('.option', { hasText: 'Language' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  expect(
    await page.evaluate(() =>
      JSON.parse(localStorage.getItem('alter.afterhours.1')!).s.posts.some((p: { a: number }) => p.a === -1),
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
});
