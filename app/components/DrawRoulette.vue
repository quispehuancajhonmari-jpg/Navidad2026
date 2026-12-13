<script setup lang="ts">
import { Gift, Sparkles } from '@lucide/vue'

/**
 * Individual roulette (Phase 5).
 *
 * It is **exclusively visual**: it never computes nor modifies assignments and
 * it never shows the names of the other participants (RR-03). The only thing
 * it shows is the participant's own name and, when the reveal is over, the
 * result that the server authorized.
 */
const props = withDefaults(
  defineProps<{
    spinning: boolean
    label: string
    caption?: string
    countdown?: number | null
  }>(),
  { caption: '', countdown: null },
)

const bulbColors = [
  'bg-amber-300 shadow-amber-300/90',
  'bg-red-400 shadow-red-400/90',
  'bg-emerald-300 shadow-emerald-300/90',
  'bg-white shadow-white/90',
]

// 12 focos determinísticos alrededor del marco dorado
const bulbs = Array.from({ length: 12 }, (_, i) => {
  const rad = ((i * 30 - 90) * Math.PI) / 180
  const x = Math.round((50 + 47.5 * Math.cos(rad)) * 100) / 100
  const y = Math.round((50 + 47.5 * Math.sin(rad)) * 100) / 100
  return {
    id: i,
    left: `${x}%`,
    top: `${y}%`,
    color: bulbColors[i % bulbColors.length],
    delay: `${(i % 4) * 0.22}s`,
  }
})
</script>

<template>
  <div
    class="flex flex-col items-center gap-4"
    role="group"
    aria-label="Ruleta individual de tu amigo secreto"
  >
    <p class="sr-only" role="status" aria-live="polite">
      {{ props.spinning ? 'La ruleta está girando.' : `Ruleta de ${props.label}.` }}
    </p>
    <div class="relative aspect-square w-full max-w-[19rem]">
      <!-- Resplandor cálido detrás de la ruleta al girar -->
      <div
        aria-hidden="true"
        class="pointer-events-none absolute -inset-3 rounded-full bg-gradient-to-tr from-amber-400/35 via-red-500/20 to-emerald-400/30 blur-xl transition-opacity duration-500"
        :class="props.spinning ? 'opacity-100 animate-pulse' : 'opacity-40'"
      />

      <!-- Puntero -->
      <div
        aria-hidden="true"
        class="absolute left-1/2 top-0 z-20 -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-300 bg-gradient-to-b from-amber-300 to-amber-500 px-2.5 py-1 text-[11px] font-bold text-amber-950 shadow-md transition-transform"
        :class="{ 'roulette-pointer-tick': props.spinning }"
      >
        ▼
      </div>

      <!-- Marco -->
      <div
        class="relative size-full rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-red-500 p-3 shadow-lg shadow-amber-900/20 ring-4 ring-white/80 transition-shadow duration-300"
        :class="{ 'shadow-xl shadow-amber-500/30': props.spinning }"
      >
        <!-- Focos navideños en el marco -->
        <span
          v-for="bulb in bulbs"
          :key="bulb.id"
          aria-hidden="true"
          class="pointer-events-none absolute z-10 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full shadow-[0_0_8px_2px]"
          :class="[bulb.color, props.spinning ? 'roulette-bulb-fast' : 'roulette-bulb']"
          :style="{
            left: bulb.left,
            top: bulb.top,
            animationDelay: bulb.delay,
          }"
        />

        <div class="relative size-full overflow-hidden rounded-full ring-2 ring-amber-950/10">
          <!-- Disco -->
          <div
            class="roulette-disc size-full"
            :class="{ 'roulette-spin': props.spinning }"
            aria-hidden="true"
          />

          <!-- Centro -->
          <div
            class="absolute left-1/2 top-1/2 flex size-[58%] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full bg-white/95 px-3 text-center shadow-inner ring-4 ring-amber-950/10"
          >
            <template v-if="props.spinning && props.countdown && props.countdown > 0">
              <span class="text-[10px] font-semibold uppercase tracking-[0.2em] text-red-600">
                ¡Ya casi!
              </span>
              <span
                :key="props.countdown"
                class="mt-0.5 animate-bounce text-4xl font-black text-red-700"
              >
                {{ props.countdown }}
              </span>
            </template>
            <template v-else>
              <span
                class="mb-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-red-50 text-red-600"
                :class="{ 'animate-bounce': props.spinning }"
                aria-hidden="true"
              >
                <Sparkles v-if="props.spinning" class="size-3.5 text-amber-500" />
                <Gift v-else class="size-3.5" />
              </span>
              <span class="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                Tu turno
              </span>
              <span class="mt-0.5 line-clamp-2 text-sm font-bold text-slate-900">
                {{ props.label }}
              </span>
            </template>
          </div>
        </div>
      </div>
    </div>

    <p v-if="props.caption" class="text-center text-sm font-medium text-slate-600">
      {{ props.caption }}
    </p>
  </div>
</template>
