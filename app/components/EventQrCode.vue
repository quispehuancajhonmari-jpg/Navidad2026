<script setup lang="ts">
import { encode } from 'uqr'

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
    <div class="rounded-2xl border border-emerald-900/10 bg-white p-3 shadow-sm">
      <svg
        :viewBox="viewBox"
        :width="size"
        :height="size"
        role="img"
        :aria-label="label"
        shape-rendering="crispEdges"
        class="block h-auto w-full max-w-[11rem] text-slate-900"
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
    <figcaption class="text-[11px] font-medium text-slate-500">{{ label }}</figcaption>
  </figure>
</template>
