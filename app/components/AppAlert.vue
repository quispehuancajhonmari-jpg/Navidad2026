<script setup lang="ts">
type Variant = 'error' | 'success' | 'info' | 'warning'

const props = withDefaults(defineProps<{ variant?: Variant; title?: string }>(), {
  variant: 'info',
  title: undefined,
})

const variantClasses: Record<Variant, string> = {
  error: 'border-rose-200 bg-rose-50 text-rose-800',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  info: 'border-sky-200 bg-sky-50 text-sky-800',
  warning: 'border-amber-200 bg-amber-50 text-amber-900',
}
</script>

<template>
  <div role="alert" :class="['rounded-xl border px-4 py-3 text-sm shadow-sm', variantClasses[props.variant]]">
    <p v-if="props.title" class="font-semibold">{{ props.title }}</p>
    <div :class="props.title ? 'mt-1' : ''">
      <slot />
    </div>
  </div>
</template>
