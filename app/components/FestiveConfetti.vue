<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    active?: boolean
  }>(),
  {
    active: false,
  },
)

const colors = ['#dc2626', '#059669', '#f59e0b', '#fbbf24', '#f43f5e', '#34d399']

// Piezas determinísticas para evitar diferencias entre SSR y cliente
const pieces = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  left: `${(i * 19 + 4) % 96 + 2}%`,
  delay: `${(i % 7) * 0.08}s`,
  duration: `${1.8 + (i % 5) * 0.35}s`,
  drift: `${((i % 2 === 0 ? 1 : -1) * (18 + (i % 4) * 12))}px`,
  rotate: `${(i * 47) % 360}deg`,
  color: colors[i % colors.length],
  isStar: i % 4 === 0,
}))
</script>

<template>
  <div
    v-if="props.active"
    aria-hidden="true"
    class="pointer-events-none fixed inset-0 z-40 overflow-hidden"
  >
    <span
      v-for="piece in pieces"
      :key="piece.id"
      class="confetti-piece absolute -top-4 block"
      :style="{
        left: piece.left,
        animationDelay: piece.delay,
        animationDuration: piece.duration,
        '--confetti-drift': piece.drift,
        '--confetti-rotate': piece.rotate,
      }"
    >
      <svg v-if="piece.isStar" class="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none">
        <path
          d="M8 1L9.9 5.6L14.8 6.1L11.1 9.4L12.2 14.2L8 11.7L3.8 14.2L4.9 9.4L1.2 6.1L6.1 5.6L8 1Z"
          :fill="piece.color"
        />
      </svg>
      <span
        v-else
        class="block h-2.5 w-1.5 rounded-sm"
        :style="{ backgroundColor: piece.color }"
      />
    </span>
  </div>
</template>

<style scoped>
.confetti-piece {
  animation-name: confettiFall;
  animation-timing-function: cubic-bezier(0.2, 0.7, 0.3, 1);
  animation-fill-mode: forwards;
  will-change: transform, opacity;
}

@keyframes confettiFall {
  0% {
    opacity: 0;
    transform: translate3d(0, -10px, 0) rotate(0deg) scale(0.8);
  }
  12% {
    opacity: 1;
  }
  80% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform: translate3d(var(--confetti-drift, 20px), 85vh, 0)
      rotate(calc(var(--confetti-rotate, 180deg) + 360deg)) scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .confetti-piece {
    display: none;
  }
}
</style>
