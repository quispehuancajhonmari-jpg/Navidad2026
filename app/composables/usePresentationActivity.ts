/**
 * Shared flag for "the participant is in the middle of the reveal".
 *
 * PwaManager uses it to postpone the update banner while the roulette is
 * ready or spinning, so a new version can never cover the spin button or the
 * animation. The flag lives in Nuxt state so it survives page transitions.
 */
export function usePresentationActivity() {
  const presentationActive = useState<boolean>('presentation-active', () => false)

  function setPresentationActive(active: boolean): void {
    presentationActive.value = active
  }

  return { presentationActive, setPresentationActive }
}
