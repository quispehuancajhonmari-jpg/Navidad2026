<script setup lang="ts">
import { ArrowLeft, Snowflake, Sparkles, TreePine } from '@lucide/vue'

withDefaults(
  defineProps<{
    title: string
    highlight?: string
    description?: string
    badge?: string
    backTo?: string
    backLabel?: string
  }>(),
  {
    highlight: undefined,
    description: undefined,
    badge: undefined,
    backTo: undefined,
    backLabel: 'Volver',
  },
)
</script>

<template>
  <header
    class="stagger-1 relative overflow-hidden rounded-3xl border border-amber-200/40 bg-gradient-to-br from-[#071f1b] via-[#0e3029] to-[#280d14] p-6 text-white shadow-lg shadow-emerald-950/15 sm:p-8"
  >
    <Snowflake
      aria-hidden="true"
      class="spin-slow pointer-events-none absolute -right-6 -top-6 size-32 text-white/[0.06]"
    />
    <TreePine
      aria-hidden="true"
      class="pointer-events-none absolute -bottom-4 right-14 size-24 text-emerald-300/[0.07]"
    />

    <div class="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div class="flex flex-wrap items-center gap-2">
          <NuxtLink
            v-if="backTo"
            :to="backTo"
            class="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-emerald-100 transition hover:bg-white/15 hover:text-white"
          >
            <ArrowLeft class="size-3.5" aria-hidden="true" />
            {{ backLabel }}
          </NuxtLink>

          <span
            v-if="badge"
            class="inline-flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-200"
          >
            <Sparkles class="size-3.5 text-amber-300" aria-hidden="true" />
            {{ badge }}
          </span>
        </div>

        <h1 class="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          {{ title }}
          <span v-if="highlight" class="text-amber-300">{{ highlight }}</span>
        </h1>
        <p v-if="description" class="mt-1.5 max-w-2xl text-sm leading-relaxed text-emerald-100/80">
          {{ description }}
        </p>
      </div>

      <div v-if="$slots.actions" class="flex shrink-0 flex-wrap items-center gap-2">
        <slot name="actions" />
      </div>
    </div>
  </header>
</template>
