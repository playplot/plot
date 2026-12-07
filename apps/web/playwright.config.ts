// End-to-end checks against the offline build (dist/ALTER.html): no Claude, no network, and every test
// gets fresh storage, so a real save is never touched. Replaces the old browser.js and flow.test.js.
import { defineConfig } from '@playwright/test';

// E2E_PORT picks another port when 4330 is busy. --bypass-lock: this preview may run beside a dev server.
const port = Number(process.env.E2E_PORT) || 4330;

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${port}/`,
    // Edge ships with Windows; on CI set PW_CHANNEL=chromium after `npx playwright install chromium`.
    channel: process.env.PW_CHANNEL || 'msedge',
    serviceWorkers: 'block',
  },
  webServer: {
    command: `npx vite preview --port ${port} --strictPort --host 127.0.0.1 --bypass-lock`,
    url: `http://127.0.0.1:${port}/ALTER.html`,
    reuseExistingServer: false,
  },
});
