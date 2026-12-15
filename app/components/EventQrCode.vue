<script setup lang="ts">
import { encode } from 'uqr'
import { ScanLine } from '@lucide/vue'

const props = withDefaults(
  defineProps<{
    url: string
    size?: number
    label?: string
  }>(),
  {
    size: 176,
    label: 'Código QR de Google Maps',
  },
)

const matrix = computed(() => encode(props.url, { ecc: 'M' }).data)

const viewBox = computed(() => {
  const dimension = matrix.value.length || 1
  return `0 0 ${dimension} ${dimension}`
})

const cells = computed(() => {
  const result: Array<{ x: number; y: number }> = []
  const data = matrix.value
  for (let y = 0; y < data.length; y += 1) {
    const row = data[y]
    if (!row) continue
    for (let x = 0; x < row.length; x += 1) {
      if (row[x]) result.push({ x, y })
    }
  }
  return result
})
</script>

<template>
  <figure class="inline-flex flex-col items-center gap-2">
    <div
      class="relative rounded-2xl border border-amber-300/60 bg-gradient-to-br from-[#06281f] via-[#0b4a36] to-[#145c43] p-3 shadow-md shadow-emerald-950/20"
    >
      <span
        aria-hidden="true"
        class="pointer-events-none absolute -left-1 -top-2 select-none text-base leading-none text-amber-300"
        >✦</span
      >
      <span
        aria-hidden="true"
        class="pointer-events-none absolute -right-1 -top-2 select-none text-base leading-none text-red-300"
        >❄</span
      >
      <span
        aria-hidden="true"
        class="pointer-events-none absolute -bottom-2 -left-1 select-none text-base leading-none text-red-300"
        >❄</span
      >
      <span
        aria-hidden="true"
        class="pointer-events-none absolute -bottom-2 -right-1 select-none text-base leading-none text-amber-300"
        >✦</span
      >
      <!-- Marco blanco con margen de silencio: el QR queda intacto y legible -->
      <div class="rounded-xl bg-white p-2.5 ring-4 ring-amber-200/70">
        <svg
          :viewBox="viewBox"
          :width="size"
          :height="size"
          role="img"
          :aria-label="label"
          shape-rendering="crispEdges"
          class="block h-auto w-[10.5rem] max-w-full text-slate-950 sm:w-[11rem]"
        >
          <rect width="100%" height="100%" fill="#ffffff" />
          <rect
            v-for="(cell, index) in cells"
            :key="index"
            :x="cell.x"
            :y="cell.y"
            width="1"
            height="1"
            fill="currentColor"
          />
        </svg>
      </div>
    </div>
    <figcaption
      class="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-700/15"
    >
      <ScanLine class="size-3.5 text-emerald-700" aria-hidden="true" />
      {{ label }}
    </figcaption>
  </figure>
</template>
