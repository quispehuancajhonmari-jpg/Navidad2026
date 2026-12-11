<script setup lang="ts">
import { Loader2 } from '@lucide/vue'

withDefaults(defineProps<{ label?: string }>(), { label: 'Cargando…' })
</script>

<template>
  <div class="flex items-center justify-center gap-2 py-8 text-sm text-slate-500" role="status">
    <Loader2 class="size-5 animate-spin text-emerald-700" aria-hidden="true" />
    <span>{{ label }}</span>
  </div>
</template>
