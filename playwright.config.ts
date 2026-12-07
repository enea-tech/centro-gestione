import { defineConfig, devices } from '@playwright/test';

const PORTA = 5180;

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: `http://localhost:${PORTA}/centro-gestione/`,
    locale: 'it-IT',
    timezoneId: 'Europe/Rome',
  },
  projects: [{ name: 'iPhone', use: { ...devices['iPhone 15'] } }],
  webServer: {
    command: `npx vite --port ${PORTA} --strictPort`,
    url: `http://localhost:${PORTA}/centro-gestione/`,
    reuseExistingServer: !process.env.CI,
    // I test non toccano MAI il Supabase vero: indirizzo e chiave finti, le risposte sono simulate.
    env: { VITE_SUPABASE_URL: 'https://esempio.supabase.co', VITE_SUPABASE_KEY: 'chiave-finta' },
  },
});
