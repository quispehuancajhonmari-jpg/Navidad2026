<script setup lang="ts">
import { Inbox } from '@lucide/vue'

withDefaults(defineProps<{ title: string; description?: string }>(), { description: '' })
</script>

<template>
  <div class="rounded-2xl border border-dashed border-emerald-900/15 bg-white/90 px-6 py-10 text-center shadow-sm">
    <span class="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/15">
      <Inbox class="size-5" aria-hidden="true" />
    </span>
    <h3 class="mt-3 text-sm font-semibold text-slate-900">{{ title }}</h3>
    <p v-if="description" class="mx-auto mt-1 max-w-md text-sm text-slate-500">{{ description }}</p>
    <div v-if="$slots.default" class="mt-4 flex justify-center">
      <slot />
    </div>
  </div>
</template>
