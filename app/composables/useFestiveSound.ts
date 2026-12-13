/**
 * Optional synthesized festive sound effects via Web Audio API.
 * Muted by default; requires an explicit user toggle to enable audio.
 */
export function useFestiveSound() {
  const enabled = ref(false)
  let ctx: AudioContext | null = null

  function getContext(): AudioContext | null {
    if (!import.meta.client || !enabled.value) return null
    if (!ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return null
      ctx = new AudioCtx()
    }
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {})
    }
    return ctx
  }

  function toggleSound() {
    enabled.value = !enabled.value
    if (enabled.value) {
      playTick()
    }
  }

  function playTick() {
    const audio = getContext()
    if (!audio) return
    const now = audio.currentTime
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(680, now)
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.045)
    gain.gain.setValueAtTime(0.06, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05)
    osc.connect(gain)
    gain.connect(audio.destination)
    osc.start(now)
    osc.stop(now + 0.055)
  }

  function playRevealChime() {
    const audio = getContext()
    if (!audio) return
    const notes = [523.25, 659.25, 783.99, 1046.5] // C5, E5, G5, C6
    const start = audio.currentTime
    notes.forEach((freq, idx) => {
      const t = start + idx * 0.09
      const osc = audio.createOscillator()
      const gain = audio.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, t)
      gain.gain.setValueAtTime(0.001, t)
      gain.gain.linearRampToValueAtTime(0.11, t + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45)
      osc.connect(gain)
      gain.connect(audio.destination)
      osc.start(t)
      osc.stop(t + 0.46)
    })
  }

  onUnmounted(() => {
    if (ctx && ctx.state !== 'closed') {
      void ctx.close().catch(() => {})
    }
  })

  return {
    soundEnabled: enabled,
    toggleSound,
    playTick,
    playRevealChime,
  }
}
