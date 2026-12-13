/**
 * Pure helpers for the PWA update/install UI.
 *
 * Keeping the decisions here (instead of inside the component) makes them
 * unit-testable and documents the policy:
 * - an update is never applied automatically;
 * - the prompt waits while the participant is using the roulette;
 * - "not now" only hides the banner, the waiting worker stays ready.
 */

export type PwaUpdateState = 'hidden' | 'deferred' | 'prompt'

export type UpdatePromptInput = {
  needRefresh: boolean
  presentationActive: boolean
  dismissed: boolean
}

export function resolveUpdatePrompt(input: UpdatePromptInput): PwaUpdateState {
  if (!input.needRefresh || input.dismissed) return 'hidden'
  return input.presentationActive ? 'deferred' : 'prompt'
}

export type InstallPromptInput = {
  available: boolean
  installed: boolean | undefined
  dismissed: boolean
}

export function shouldShowInstallPrompt(input: InstallPromptInput): boolean {
  return input.available && input.installed !== true && !input.dismissed
}

export type InstallCtaState = 'hidden' | 'install' | 'help'

export type InstallCtaInput = {
  /** The client has hydrated and the PWA state is available. */
  mounted: boolean
  installed: boolean
  /** The browser captured `beforeinstallprompt`. */
  installable: boolean
  /** The visitor is on Android. */
  android: boolean
}

/**
 * Login-screen install call to action.
 *
 * - `install`: the native prompt is available, show "Descargar app".
 * - `help`: no native prompt (yet) on Android. The button is still offered
 *   because the event can arrive after hydration, but tapping it always tries
 *   the native prompt first; the manual Chrome steps are only a last resort.
 * - `hidden`: already installed, still hydrating, or a platform where there
 *   is nothing useful to offer.
 */
export function resolveInstallCta(input: InstallCtaInput): InstallCtaState {
  if (!input.mounted || input.installed) return 'hidden'
  if (input.installable) return 'install'
  return input.android ? 'help' : 'hidden'
}

/**
 * Phases in which a bottom banner could cover the roulette or the spin button.
 * The result (`revealed`) is static, so the normal prompt is fine there.
 */
export function isPresentationActivePhase(phase: string): boolean {
  return phase === 'ready' || phase === 'spinning'
}
