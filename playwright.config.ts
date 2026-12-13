import { defineConfig, devices } from '@playwright/test'

// Load the local .env (same file the dev server uses) so the e2e fixtures can
// talk to Supabase with the service role. Never prints or commits secrets.
try {
  process.loadEnvFile('.env')
} catch {
  // No .env present: the tests that need Supabase will skip explicitly.
}

const port = Number(process.env.PORT ?? 3000)
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://localhost:${port}`

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  timeout: 180_000,
  // La base de datos del proyecto está en una región lejana (cada consulta
  // tarda ~0,4 s), así que las aserciones sobre UI necesitan margen cuando la
  // suite corre en paralelo.
  expect: { timeout: 15_000 },
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `pnpm dev --port ${port}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
