// The game played start to finish offline, and every main screen at 12 phone-to-desktop widths.
import { expect, test, type Page } from '@playwright/test';

const widths = [320, 360, 375, 390, 393, 412, 430, 768, 1024, 1280, 1440, 1920];

async function join(page: Page, world = 'Football & Sports') {
  await page.goto('PLOT.html');
  await page.evaluate(() => localStorage.setItem('alter.photos', 'off'));
  await page.reload();
  await page.fill('#name', 'Sam Test');
  await page.fill('#handle', 'sam.test');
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
    await page.goto('PLOT.html');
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
  const day = await page.locator('.main header').first().textContent();
  await page.click('#reply button');
  // Replying gives an outcome with no next-day button, and the day does not move.
  await expect(sheet(page).locator('.outcome')).toContainText('replied to you');
  await expect(sheet(page).locator('.nextday')).toHaveCount(0);
  await sheet(page).locator('.primary.full').click();
  await expect(page.locator('.thread .comment', { hasText: 'Great take' }).first()).toBeVisible();
  expect(await page.locator('.main header').first().textContent()).toBe(day);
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
  await sheet(page).locator('.event-choices .option').first().click();
  await sheet(page).getByRole('button', { name: 'Send response' }).click();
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

test('an Arab star posts stories in Arabic', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await join(page, 'Pop Stars');
  await go(page, '/explore');
  await page.fill('#search', 'Amr Diab');
  await page.locator('#stars .account', { hasText: 'Amr Diab' }).locator('.follow').click();
  await page.locator('#stars .account', { hasText: 'Amr Diab' }).locator('.row').click();
  await expect(page.locator('.profile .native-name')).toHaveText('عمرو دياب');
  // Regional stars load after the first screen and are searchable like the built-in ones.
  await go(page, '/explore');
  await page.fill('#search', 'Yassine Bounou');
  await expect(page.locator('#stars .account', { hasText: 'Yassine Bounou' })).toBeVisible();
  await go(page, '/');
  await page.getByRole('button', { name: 'View story by Amr Diab' }).click();
  await expect(page.locator('dialog.story-viewer[open] .story strong')).toHaveText(/[ء-ي]/);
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

test('reroll and rewrite an event, edit an answer, publish reactions tomorrow', async ({ page }) => {
  await join(page);
  await page.locator('.quick [aria-label="Start an event"]').click();
  const event = sheet(page);
  const first = await event.locator('#dialog-title').innerText();
  await event.getByRole('button', { name: 'Reroll' }).click();
  await expect(event.locator('#dialog-title')).not.toHaveText(first);
  await event.getByRole('button', { name: 'Rewrite event' }).click();
  await event.locator('#event-title').fill('A radio interview');
  await event.locator('#event-story').fill('A producer invites you to explain your announcement live.');
  await event.getByRole('button', { name: 'Update event' }).click();
  await expect(event.locator('#dialog-title')).toHaveText('A radio interview');
  const choices = event.locator('.event-choices button');
  await expect(choices).toHaveCount(3);
  const picked = await choices.first().innerText();
  const before = await page.locator('#feed article').count();
  await choices.first().click();
  await expect(event.locator('#own')).toHaveValue(picked);
  const custom = 'Cancel the interview and donate the appearance fee.';
  await event.locator('#own').fill(custom);
  await event.getByRole('button', { name: 'Send response' }).click();
  await expect(event.locator('.outcome')).toContainText(custom);
  await expect(page.locator('#feed article')).toHaveCount(before);
  await event.locator('.nextday').click();
  await expect(event.locator('.daycard')).toContainText('Day 2');
  await event.locator('.primary.full').click();
  await expect(page.locator('#feed article').first()).toContainText(custom);
  await expect(page.locator('.day').filter({ hasText: 'Yesterday' })).toBeVisible();
});

test('profile totals and blue mentions match the actual actions', async ({ page }) => {
  await join(page);
  await go(page, '/progress');
  await expect(page.locator('.progress .stat b')).toHaveText(['0%', '0%', '0%', '0%', '0%']);
  await expect(page.getByRole('meter', { name: 'Clout' })).toHaveAttribute('aria-valuenow', '0');
  await expect(page.locator('.pad.progress')).toContainText('Reach 100,000 followers for verification');
  await go(page, '/explore');
  await page.fill('#search', 'Cristiano Ronaldo');
  await page.locator('#stars .account', { hasText: 'Cristiano Ronaldo' }).locator('.follow').click();
  await go(page, '/profile');
  const counts = page.locator('.profile-counts b');
  await expect(counts.nth(1)).toHaveText('1');
  await expect(counts.nth(2)).toHaveText('0');

  await go(page, '/');
  await page.click('.quick .grow');
  await page.fill('#publish textarea', '@cristiano.ronaldo did you see our training session?');
  await page.click('#publish button.primary');
  await expect(sheet(page).locator('.outcome')).toBeVisible();
  await sheet(page).getByRole('button', { name: 'Close' }).click();
  const playerPost = page.locator('#feed article').first();
  await expect(playerPost.locator('.mention').first()).toHaveCSS('color', 'rgb(29, 155, 240)');
  const displayedReplies = Number(await playerPost.locator('.reply').innerText());
  expect(displayedReplies).toBeGreaterThan(0);
  await playerPost.locator('.reply').click();
  await expect(page.locator('.thread .comment')).toHaveCount(displayedReplies);

  await go(page, '/profile');
  await expect(counts.nth(2)).toHaveText('1');
  await expect(page.locator('.profile h2 .verified')).toHaveCount(0);
  await page.evaluate(() => {
    const slot = JSON.parse(localStorage.getItem('alter.afterhours.1')!);
    slot.s.followers = 100_000;
    localStorage.setItem('alter.afterhours.1', JSON.stringify(slot));
  });
  await page.reload();
  await expect(page.locator('.profile h2 .verified')).toHaveCSS('fill', 'rgb(29, 155, 240)');
});

test('notifications split into New and Earlier, and Mark all read clears them', async ({ page }) => {
  await join(page);
  await page.click('.quick .grow');
  await page.fill('#publish textarea', 'First post here');
  await page.click('#publish button.primary');
  await expect(sheet(page).locator('.outcome')).toBeVisible();
  await sheet(page).getByRole('button', { name: 'Close' }).click();
  await expect(page.locator('nav.desktop-nav .notes i')).toBeVisible();
  await go(page, '/notifications');
  await expect(page.locator('.notes-head h4')).toHaveText('New');
  expect(await page.locator('.notice.unread').count()).toBeGreaterThan(0);
  await expect(page.locator('nav.desktop-nav .notes i')).toHaveCount(0);
  await page.locator('.mark-read').click();
  await expect(page.locator('.notice.unread')).toHaveCount(0);
  await expect(page.locator('.notes-head')).toHaveCount(0);
});

test('N opens the composer and Ctrl+Enter posts', async ({ page }) => {
  await join(page);
  await page.keyboard.press('n');
  await page.fill('#publish textarea', 'Posted from the keyboard');
  await page.keyboard.press('Control+Enter');
  await expect(sheet(page).locator('.outcome')).toContainText('Heat');
  // N does nothing while a sheet is open or a field is focused.
  await page.keyboard.press('n');
  await expect(page.locator('#publish')).toHaveCount(0);
});

test('every visible control on a 375px phone has a 44px tap area', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await join(page);
  for (const path of ['/', '/explore', '/notifications', '/progress', '/profile']) {
    await go(page, path);
    await expect(page.locator('.main header h3')).toBeVisible();
    const small = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('button, a[href], summary')]
        .filter((b) => {
          const r = b.getBoundingClientRect();
          return r.width && r.height && r.bottom > 0 && r.top < innerHeight && !b.closest('.by');
        })
        .map((b) => {
          const r = b.getBoundingClientRect(),
            p = getComputedStyle(b, '::before'),
            hit = p.content !== 'none' && getComputedStyle(b).position !== 'static';
          const h = hit ? r.height - parseFloat(p.top) - parseFloat(p.bottom) : r.height,
            w = hit ? r.width - parseFloat(p.left) - parseFloat(p.right) : r.width;
          return Math.min(h, w) < 43.5
            ? `${b.className || b.tagName} ${b.textContent?.trim().slice(0, 20)} ${Math.round(w)}x${Math.round(h)}`
            : '';
        })
        .filter(Boolean),
    );
    expect(small, path).toEqual([]);
  }
});

test('Arabic shows no English interface text', async ({ page }) => {
  await join(page);
  await page.locator('nav.desktop-nav .settings').click();
  await sheet(page).locator('.option', { hasText: 'Language' }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  // Interface only: posts, people's names, bios and chat bubbles are content, not interface.
  const english = () =>
    page.evaluate(() => {
      const skip =
        'article, .row, .account, .notice .grow b, .bubble, .story, .who, .mention, .worldcard, .profile-top, .history, .rail h2, .goal-card h2, .profile h2, .profile-bio, .profile small[dir=ltr], .stories, .trend, #toast';
      const allow =
        /^(PLOT|Claude|XP|Wikimedia|Commons|CREDITS|Google|Gemini|Ko|fi|CC|BY|SA|Dubai|After|Hours|English|PM|AM|Sam|Test|npm|run|dev)$/; // Sam Test is the test player; npm run dev is a command.
      const words = new Set<string>();
      for (const el of document.querySelectorAll<HTMLElement>(
        'button, h2, h3, h4, label, small, .empty, p, summary, [aria-label], [placeholder], [title]',
      )) {
        if (el.closest(skip) || !el.getClientRects().length) continue;
        const own = [...el.childNodes]
          .filter((n) => n.nodeType === 3)
          .map((n) => n.textContent)
          .join(' ');
        const text = [
          own,
          el.getAttribute('aria-label'),
          el.getAttribute('placeholder'),
          el.getAttribute('title'),
        ].join(' ');
        for (const w of text.match(/[A-Za-z]{3,}/g) || []) if (!allow.test(w)) words.add(w);
      }
      return [...words];
    });
  for (const path of [
    '/',
    '/explore',
    '/notifications',
    '/messages',
    '/progress',
    '/profile',
    '/worlds',
    '/bookmarks',
  ]) {
    await go(page, path);
    await expect(page.locator('.main header h3')).toBeVisible();
    await expect(page.locator('.main [aria-busy]')).toHaveCount(0);
    expect(await english(), path).toEqual([]);
  }
  await page.locator('nav.desktop-nav .settings').click();
  expect(await english(), 'settings').toEqual([]);
});

test('Freeform: find a leader by category, follow at 0%, comment on a story', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await join(page, 'Freeform');
  // Stars drop in from outside the world.
  await expect(page.locator('#feed article .verified').first()).toBeVisible();
  await go(page, '/explore');
  await page.locator('.filters button', { hasText: 'World leaders' }).click();
  await page.locator('.filters.regions button', { hasText: 'Europe' }).click();
  const macron = page.locator('#stars .account', { hasText: 'Vladimir Putin' });
  await expect(macron).toBeVisible();
  await expect(page.locator('#stars .account', { hasText: 'Taylor Swift' })).toHaveCount(0);
  await page.locator('.filters button', { hasText: 'For you' }).click(); // back to all types
  await page.locator('.filters.regions button', { hasText: 'Europe' }).click(); // and all regions
  await page.fill('#search', 'Taylor Swift');
  await page.locator('#stars .account', { hasText: 'Taylor Swift' }).locator('.follow').click();
  await page.locator('#stars .account', { hasText: 'Taylor Swift' }).locator('.row').click();
  await expect(page.getByText('Trust 0 / 100').first()).toBeAttached(); // inside Account details
  await go(page, '/');
  await page.getByRole('button', { name: 'View story by Taylor Swift' }).click();
  const viewer = page.locator('dialog.story-viewer[open]');
  await viewer.locator('.story-comments-toggle').click();
  await expect(viewer.locator('.story-comments p').first()).toBeVisible();
  await viewer.locator('.story-mode input').check();
  await viewer.locator('#sreply input').fill('obsessed with this');
  await viewer.locator('#sreply button').click();
  await expect(sheet(page).locator('.outcome')).toContainText('story');
  await expect(sheet(page).locator('.nextday')).toHaveCount(0);
});
