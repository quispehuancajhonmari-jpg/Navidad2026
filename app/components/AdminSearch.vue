<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Search, X } from '@lucide/vue'

const props = defineProps<{
  modelValue: string
  placeholder?: string
  debounceMs?: number
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
  search: [value: string]
}>()

const debounceMs = props.debounceMs ?? 300
const localValue = ref(props.modelValue)
let debounceTimer: ReturnType<typeof setTimeout> | null = null

watch(
  () => props.modelValue,
  (v) => {
    localValue.value = v
  },
)

function onInput(value: string) {
  localValue.value = value
  emit('update:modelValue', value)

  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    emit('search', value)
  }, debounceMs)
}

function clear() {
  onInput('')
}
</script>

<template>
  <div class="relative">
    <label for="admin-search" class="sr-only">{{ placeholder || 'Buscar' }}</label>
    <div class="relative">
      <Search class="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" aria-hidden="true" />
      <input
        id="admin-search"
        type="search"
        v-model="localValue"
        :placeholder="placeholder || 'Buscar…'"
        class="w-full pl-10 pr-10 rounded-xl border border-slate-300/90 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition"
        @input="(e) => onInput((e.target as HTMLInputElement).value)"
      />
      <button
        v-if="localValue"
        type="button"
        class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition"
        @click="clear"
        aria-label="Limpiar búsqueda"
      >
        <X class="size-4" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>