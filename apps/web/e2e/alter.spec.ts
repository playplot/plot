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

test('stories: open, step, pause, reply', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await join(page, 'Pop Stars');
  // Only followed stars post stories: follow the first star in the feed.
  await go(page, '/explore');
  await page.locator('#stars .account .follow').first().click();
  await page.locator('#stars .account .follow').nth(1).click();
  await go(page, '/');
  const tray = page.locator('.stories button');
  await expect(tray.first()).toBeVisible();
  await tray.first().click();
  const viewer = page.locator('dialog.story-viewer[open]');
  await expect(viewer.locator('.story strong')).not.toBeEmpty();
  const first = await viewer.locator('#dialog-title').textContent();
  await viewer.locator('.story-tools button', { hasText: 'Pause' }).click();
  await expect(viewer.locator('.story-tools button', { hasText: 'Resume' })).toBeVisible();
  await viewer.locator('[data-a="storyStep:1"]').click();
  await expect(viewer.locator('#dialog-title')).not.toHaveText(first || '');
  await viewer.locator('[data-a="storyStep:-1"]').click();
  await expect(viewer.locator('#dialog-title')).toHaveText(first || '');
  await viewer.locator('#sreply input').fill('Love this');
  await viewer.locator('#sreply button').click();
  await expect(page).toHaveURL(/#\/messages\/\d+/);
  await expect(page.locator('.history .bubble.mine').last()).toHaveText('Love this');
  await expect(tray.first()).toHaveCount(0); // tray is on Home only
  await go(page, '/');
  await expect(page.locator('.stories button.viewed').first()).toBeVisible();
});

test('a new profile photo is positioned, saved and restorable', async ({ page }) => {
  await join(page);
  await go(page, '/profile');
  await page.locator('.profile details summary').click();
  // A 2x2 red PNG.
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGP4z8DAwMDAxAADAA4MAQGbnJc5AAAAAElFTkSuQmCC',
    'base64',
  );
  await page
    .locator('.profile details label.upload input')
    .first()
    .setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: png });
  await expect(sheet(page).locator('#crop-view')).toBeVisible();
  await sheet(page).locator('#crop-zoom').fill('150');
  await sheet(page).locator('#crop button.primary').click();
  await expect(page.locator('#toast')).toContainText('Photo saved');
  await expect(page.locator('.profile-top .face img')).toHaveAttribute('src', /^data:image\/jpeg/);
  expect(
    await page.evaluate(() =>
      JSON.parse(localStorage.getItem('alter.afterhours.1')!).s.pics['-1'].startsWith('data:image/jpeg'),
    ),
  ).toBe(true);
  await page.locator('.profile details .option', { hasText: 'Restore default picture' }).click();
  await expect(page.locator('.profile-top .face img')).toHaveCount(0);
});

test('an event answered in your own words', async ({ page }) => {
  await join(page);
  await page.locator('.quick [aria-label="Start an event"]').click();
  await expect(sheet(page).locator('.option').first()).toBeVisible();
  await sheet(page).locator('#own').fill('I call a press conference and tell the truth');
  await sheet(page).locator('#pick button.primary').click();
  await expect(sheet(page).locator('.outcome')).toBeVisible();
  await expect(sheet(page).locator('.nextday')).toBeVisible();
});
