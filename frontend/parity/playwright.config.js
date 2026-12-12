import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: /parity\.spec\.js/,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    browserName: 'chromium',
    deviceScaleFactor: 1,
    locale: 'en-US',
    timezoneId: 'UTC',
    reducedMotion: 'reduce',
    animations: 'disabled',
    launchOptions: {
      args: ['--no-proxy-server'],
    },
  },
  webServer: [
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 5173',
      url: 'http://127.0.0.1:5173',
      reuseExistingServer: false,
      timeout: 30000,
      env: { VITE_API_MODE: 'mock' },
    },
    {
      command: 'node reference-server.js',
      url: 'http://127.0.0.1:5174/health',
      reuseExistingServer: false,
      timeout: 30000,
    },
  ],
});
