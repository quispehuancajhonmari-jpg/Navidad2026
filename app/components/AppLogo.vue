<script setup lang="ts">
import { Gift } from '@lucide/vue'

withDefaults(defineProps<{ compact?: boolean; inverted?: boolean }>(), {
  compact: false,
  inverted: false,
})
</script>

<template>
  <NuxtLink
    to="/"
    :class="[
      'inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2',
      inverted
        ? 'focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#071f1b]'
        : 'focus-visible:ring-emerald-500 focus-visible:ring-offset-2',
    ]"
  >
    <span
      :class="[
        'grid size-9 place-items-center rounded-xl shadow-sm',
        inverted
          ? 'bg-gradient-to-br from-red-600 to-red-800 text-amber-200 ring-1 ring-amber-300/35'
          : 'bg-emerald-700 text-white',
      ]"
    >
      <Gift class="size-5" aria-hidden="true" />
    </span>
    <span v-if="!compact" class="flex flex-col leading-tight">
      <span :class="['text-sm font-semibold', inverted ? 'text-white' : 'text-slate-900']">
        Amigo Secreto
      </span>
      <span
        :class="[
          'text-[11px] uppercase tracking-wide',
          inverted ? 'text-emerald-200/80' : 'text-slate-500',
        ]"
      >
        Sorteo familiar
      </span>
    </span>
  </NuxtLink>
</template>
