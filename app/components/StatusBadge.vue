<script setup lang="ts">
import { computed } from 'vue'
import {
  auditActionLabel,
  auditActionTone,
  statusLabel,
} from '../../shared/utils/labels'
import type { LabelTone, StatusKind, StatusLabel } from '../../shared/utils/labels'

/**
 * One badge for every enum the UI shows.
 *
 * Pages keep using the raw values in logic and pass them here for display:
 * `<StatusBadge kind="event" :value="event.status" />`. The `data-status`
 * attribute keeps the raw value available for tests.
 */
const props = withDefaults(
  defineProps<{
    kind: StatusKind | 'audit'
    value: string
    dot?: boolean
  }>(),
  {
    dot: false,
  },
)

const info = computed<StatusLabel>(() => {
  if (props.kind === 'audit') {
    return {
      label: auditActionLabel(props.value),
      tone: auditActionTone(props.value),
    }
  }
  return statusLabel(props.kind, props.value)
})

const toneClasses: Record<LabelTone, string> = {
  neutral: 'bg-slate-100 text-slate-600 ring-slate-500/15',
  info: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  warning: 'bg-amber-50 text-amber-800 ring-amber-600/25',
  danger: 'bg-rose-50 text-rose-700 ring-rose-600/20',
}
</script>

<template>
  <span
    class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset"
    :class="toneClasses[info.tone]"
    :data-status="value"
  >
    <span v-if="dot" class="size-1.5 rounded-full bg-current" aria-hidden="true" />
    {{ info.label }}
  </span>
</template>
