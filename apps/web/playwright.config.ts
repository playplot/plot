// End-to-end checks against the offline build (dist/ALTER.html): no Claude, no network, and every test
// gets fresh storage, so a real save is never touched. Replaces the old browser.js and flow.test.js.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4330/',
    // Edge ships with Windows; on CI set PW_CHANNEL=chromium after `npx playwright install chromium`.
    channel: process.env.PW_CHANNEL || 'msedge',
    serviceWorkers: 'block',
  },
  webServer: {
    command: 'npx vite preview --port 4330 --strictPort --host 127.0.0.1',
    url: 'http://127.0.0.1:4330/ALTER.html',
    reuseExistingServer: false,
  },
});
