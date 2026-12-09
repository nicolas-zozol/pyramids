/**
 * The end-to-end tests of the waiting list: the built site served from dist/client on 4173, the API on 8787, the Postgres of apps/api/docker-compose.yml. The dev server on 5173 is never used.
 *
 * Design: features/joinlist/joinlist.design.md
 * Requirements: R-JOINLIST-82
 */
import { defineConfig, devices } from '@playwright/test';

export const SITE_ORIGIN = 'http://localhost:4173';
export const API_PORT = 8787;
export const DATABASE_URL =
  process.env.DATABASE_URL ??
  'postgres://robusta:robusta@127.0.0.1:5442/robusta_build';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: { baseURL: SITE_ORIGIN },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'node e2e/static-server.mjs',
      port: 4173,
      reuseExistingServer: false,
    },
    {
      command: 'node ../api/src/main.ts',
      port: API_PORT,
      reuseExistingServer: false,
      env: {
        PORT: String(API_PORT),
        DATABASE_URL,
        CORS_ORIGINS: SITE_ORIGIN,
      },
    },
  ],
});
