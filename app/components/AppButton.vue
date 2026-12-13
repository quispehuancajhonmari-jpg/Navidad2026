<script setup lang="ts">
import { Loader2 } from '@lucide/vue'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'festive'
type Size = 'sm' | 'md'

const props = withDefaults(
  defineProps<{
    variant?: Variant
    size?: Size
    type?: 'button' | 'submit' | 'reset'
    loading?: boolean
    disabled?: boolean
    block?: boolean
  }>(),
  {
    variant: 'primary',
    size: 'md',
    type: 'button',
    loading: false,
    disabled: false,
    block: false,
  },
)

const variantClasses: Record<Variant, string> = {
  primary:
    'bg-emerald-700 text-white shadow-sm hover:bg-emerald-800 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:scale-[0.97] focus-visible:ring-emerald-500',
  secondary:
    'border border-slate-300 bg-white text-slate-800 shadow-sm hover:bg-slate-50 hover:border-slate-400 active:scale-[0.97] focus-visible:ring-slate-400',
  ghost: 'text-slate-700 hover:bg-slate-100 active:scale-[0.97] focus-visible:ring-slate-400',
  danger:
    'bg-rose-600 text-white shadow-sm hover:bg-rose-700 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:scale-[0.97] focus-visible:ring-rose-500',
  festive:
    'btn-festive-shimmer bg-gradient-to-r from-red-700 via-red-600 to-emerald-800 text-white shadow-md shadow-red-900/20 hover:brightness-110 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-red-900/25 active:translate-y-0 active:scale-[0.97] focus-visible:ring-amber-400',
}

const sizeClasses: Record<Size, string> = {
  sm: 'px-2.5 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
}

const classes = computed(() => [
  'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200 ease-out',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
  'disabled:cursor-not-allowed disabled:opacity-60 disabled:translate-y-0 disabled:scale-100',
  sizeClasses[props.size],
  variantClasses[props.variant],
  props.loading ? 'animate-pulse' : '',
  props.block ? 'w-full' : '',
])
</script>

<template>
  <button :type="type" :disabled="disabled || loading" :class="classes">
    <Loader2 v-if="loading" class="size-4 animate-spin" aria-hidden="true" />
    <slot />
  </button>
</template>
