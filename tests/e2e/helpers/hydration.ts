import type { Page } from '@playwright/test'

/**
 * The login page ships a lot of decorative markup (snow, lights, animations),
 * so hydration can finish after Playwright has already filled the form.
 * Clicking before hydration means the `@submit` handler is not attached yet and
 * the form silently does nothing.
 *
 * This waits until Nuxt reports that the app is hydrated before interacting.
 */
export async function waitForHydration(page: Page): Promise<void> {
  await page.waitForFunction(
    () => {
      const nuxt = (window as unknown as { useNuxtApp?: () => { isHydrating?: boolean } })
        .useNuxtApp?.()
      return Boolean(nuxt) && nuxt?.isHydrating === false
    },
    undefined,
    { timeout: 30_000 },
  )
}
