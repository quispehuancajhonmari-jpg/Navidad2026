<script setup lang="ts">
import { computed } from 'vue'
import type { EventStatus } from '#shared/types/domain'
import { EVENT_STATUSES, EVENT_STATUS_TRANSITIONS } from '#shared/types/domain'
import { eventStatusActionLabel, statusLabel } from '#shared/utils/labels'

const props = defineProps<{
  currentStatus: EventStatus
  clickable?: boolean
  onStatusClick?: (status: EventStatus) => void
}>()

const statuses: EventStatus[] = ['draft', 'ready', 'drawn', 'active', 'finished', 'cancelled']

const currentIndex = computed(() => statuses.indexOf(props.currentStatus))

const nextStatuses = computed(() => {
  const allowed = EVENT_STATUS_TRANSITIONS[props.currentStatus] ?? []
  return allowed.filter((s) => s !== 'draft' || props.currentStatus === 'cancelled')
})
</script>

<template>
  <nav
    class="flex items-center gap-1 overflow-x-auto pb-2"
    aria-label="Progreso del evento"
    role="navigation"
  >
    <ol class="flex items-center gap-1" role="list">
      <template v-for="(status, index) in statuses" :key="status">
        <li class="flex items-center">
          <div
            class="relative flex flex-col items-center"
            :class="{ 'pointer-events-none': !props.clickable }"
          >
            <div
              class="flex h-8 w-8 items-center justify-center rounded-full border-2 transition-all duration-300"
              :class="[
                index < currentIndex ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-slate-300 text-slate-400',
                index === currentIndex && 'ring-4 ring-emerald-200',
              ]"
            >
              <template v-if="index < currentIndex">
                <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </template>
              <template v-else-if="index === currentIndex">
                <span class="size-2.5 rounded-full bg-current" aria-hidden="true" />
              </template>
              <template v-else>
                <span :class="index + 1" class="text-xs font-bold" aria-hidden="true" />
              </template>
            </div>

            <StatusBadge
              v-if="index === currentIndex"
              kind="event"
              :value="status"
              class="mt-1.5 text-xs whitespace-nowrap"
            />

            <span
              v-else
              class="mt-1.5 text-xs font-medium text-slate-500 whitespace-nowrap"
              :class="index < currentIndex ? 'text-emerald-700' : ''"
            >
              {{ statusLabel('event', status).label }}
            </span>

            <template v-if="props.clickable && nextStatuses.includes(status)">
              <button
                type="button"
                class="mt-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-900 underline"
                @click="props.onStatusClick?.(status)"
              >
                {{ eventStatusActionLabel(status) }}
              </button>
            </template>
          </div>

          <template v-if="index !== statuses.length - 1">
            <div
              class="h-0.5 flex-1 min-w-[60px] mx-2 transition-colors duration-300"
              :class="index < currentIndex ? 'bg-emerald-500' : 'bg-slate-200'"
              aria-hidden="true"
            />
          </template>
        </li>
      </template>
    </ol>
  </nav>
</template>