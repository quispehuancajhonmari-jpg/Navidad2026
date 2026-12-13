<script setup lang="ts">
import type { NuxtError } from '#app'
import { Home, TriangleAlert } from '@lucide/vue'

defineProps<{ error: NuxtError }>()

function goHome() {
  clearError({ redirect: '/' })
}
</script>

<template>
  <div class="grid min-h-dvh place-items-center bg-gradient-to-b from-[#f8faf8] via-[#fdfaf6] to-[#f4f7f4] px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">
    <div class="relative w-full max-w-md overflow-hidden rounded-3xl border border-emerald-900/10 bg-white/95 p-8 text-center shadow-lg shadow-emerald-950/10">
      <div aria-hidden="true" class="candy-stripe absolute inset-x-0 top-0 h-1.5" />

      <span class="mx-auto grid size-12 place-items-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-600/15">
        <TriangleAlert class="size-6" aria-hidden="true" />
      </span>

      <p class="mt-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
        Error {{ error.statusCode || 500 }}
      </p>
      <h1 class="mt-1 text-xl font-bold text-slate-900">
        {{ error.statusMessage || 'Algo salió mal' }}
      </h1>
      <p class="mt-2 text-sm text-slate-500">
        Intenta de nuevo. Si el problema continúa, avisa a un administrador.
      </p>

      <AppButton variant="festive" class="mt-6" block @click="goHome">
        <Home class="size-4" aria-hidden="true" />
        Volver al inicio
      </AppButton>
    </div>
  </div>
</template>
