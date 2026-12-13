<script setup lang="ts">
const props = defineProps<{
  rows?: number
  cols?: number
  variant?: 'table' | 'card' | 'list'
}>()

const rows = props.rows ?? 5
const cols = props.cols ?? 4
const variant = props.variant ?? 'table'
</script>

<template>
  <div v-if="variant === 'table'" class="hidden overflow-x-auto sm:block">
    <table class="w-full border-collapse text-left text-sm" aria-hidden="true">
      <thead>
        <tr class="border-b border-slate-200 bg-slate-50/70">
          <th v-for="i in cols" :key="i" class="px-5 py-3 h-8">
            <div class="h-4 w-3/4 bg-slate-200/50 rounded animate-pulse" />
          </th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-100">
        <tr v-for="r in rows" :key="r" class="transition-colors">
          <td v-for="c in cols" :key="c" class="px-5 py-3.5 h-10">
            <div class="h-4 w-3/4 bg-slate-200/50 rounded animate-pulse" />
          </td>
        </tr>
      </tbody>
    </table>

    <ul class="divide-y divide-slate-100 sm:hidden" aria-hidden="true">
      <li v-for="r in rows" :key="r" class="space-y-2 p-4">
        <div v-for="c in cols" :key="c" class="h-4 w-1/2 bg-slate-200/50 rounded animate-pulse" />
      </li>
    </ul>
  </div>

  <div v-else-if="variant === 'card'" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
    <article v-for="r in rows" :key="r" class="rounded-2xl border border-emerald-900/10 bg-white/95 p-5 shadow-sm">
      <div class="h-1 w-full bg-gradient-to-r from-emerald-600 to-emerald-400 mb-4 animate-pulse rounded" />
      <div class="space-y-3">
        <div class="h-6 w-1/3 bg-slate-200/50 rounded animate-pulse" />
        <div class="h-4 w-full bg-slate-200/50 rounded animate-pulse" />
        <div class="h-4 w-2/3 bg-slate-200/50 rounded animate-pulse" />
      </div>
    </article>
  </div>

  <div v-else class="divide-y divide-slate-100" aria-hidden="true">
    <div v-for="r in rows" :key="r" class="space-y-2 p-4">
      <div class="h-6 w-1/3 bg-slate-200/50 rounded animate-pulse" />
      <div class="h-4 w-full bg-slate-200/50 rounded animate-pulse" />
    </div>
  </div>
</template>