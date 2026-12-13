<script setup lang="ts">
import { Gift, Sparkles } from '@lucide/vue'

withDefaults(defineProps<{ label?: string }>(), { label: 'Cargando…' })
</script>

<template>
  <div class="flex flex-col items-center justify-center gap-3 py-10 text-sm text-slate-600" role="status">
    <div class="relative flex h-14 w-14 items-center justify-center">
      <!-- Aro giratorio tricolor navideño -->
      <span
        aria-hidden="true"
        class="absolute inset-0 animate-spin rounded-full border-[3px] border-emerald-200 border-t-red-600 border-r-amber-400 border-b-emerald-600"
      />
      <!-- Regalo central flotante -->
      <span
        aria-hidden="true"
        class="float-gift flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-red-50 to-amber-50 text-red-700 shadow-inner"
      >
        <Gift class="size-4" />
      </span>
      <!-- Destello -->
      <Sparkles
        aria-hidden="true"
        class="absolute -right-1 -top-1 size-4 animate-pulse text-amber-500"
      />
    </div>
    <span class="font-medium text-emerald-900/80 animate-pulse">{{ label }}</span>
  </div>
</template>
