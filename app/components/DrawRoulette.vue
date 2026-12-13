<script setup lang="ts">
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
  }>(),
  { caption: '' },
)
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
      <!-- Puntero -->
      <div
        aria-hidden="true"
        class="absolute left-1/2 top-0 z-20 -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-300 bg-gradient-to-b from-amber-300 to-amber-500 px-2 py-1 text-[10px] font-bold text-amber-950 shadow-md"
      >
        ▼
      </div>

      <!-- Marco -->
      <div
        class="absolute inset-0 rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-red-500 p-2 shadow-lg shadow-amber-900/20 ring-4 ring-white/70"
      >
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
            <span class="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
              Tu turno
            </span>
            <span class="mt-1 line-clamp-2 text-sm font-bold text-slate-900">
              {{ props.label }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <p v-if="props.caption" class="text-center text-sm text-slate-600">
      {{ props.caption }}
    </p>
  </div>
</template>
