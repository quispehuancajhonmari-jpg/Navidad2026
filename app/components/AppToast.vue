<script setup lang="ts">
import { computed } from 'vue'
import { CheckCircle2, Info, TriangleAlert, X } from '@lucide/vue'
import type { ToastVariant } from '../composables/useToast'

/**
 * Fixed toast stack for success/info/error feedback.
 *
 * Mounted once in `app.vue`; pages only call `useToast()`. It sits above the
 * PWA banners (`z-[70]`) and never captures clicks outside the toast itself.
 */
const { toasts, dismiss } = useToast()

const icons = {
  success: CheckCircle2,
  error: TriangleAlert,
  info: Info,
} satisfies Record<ToastVariant, unknown>

const variantClasses: Record<ToastVariant, string> = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  error: 'border-rose-200 bg-rose-50 text-rose-900',
  info: 'border-sky-200 bg-sky-50 text-sky-900',
}

const iconClasses: Record<ToastVariant, string> = {
  success: 'text-emerald-700',
  error: 'text-rose-700',
  info: 'text-sky-700',
}
</script>

<template>
  <Teleport to="body">
    <div
      class="pointer-events-none fixed inset-x-0 bottom-0 z-[70] flex flex-col items-center gap-2 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:items-end sm:px-4"
      aria-live="polite"
      aria-atomic="false"
    >
      <TransitionGroup
        tag="div"
        name="toast"
        class="flex w-full max-w-md flex-col gap-2"
      >
        <div
          v-for="toast in toasts"
          :key="toast.id"
          :role="toast.variant === 'error' ? 'alert' : 'status'"
          :class="[
            'pointer-events-auto flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm shadow-lg shadow-slate-950/10',
            variantClasses[toast.variant],
          ]"
        >
          <component
            :is="icons[toast.variant]"
            :class="['mt-0.5 size-4 shrink-0', iconClasses[toast.variant]]"
            aria-hidden="true"
          />
          <p class="min-w-0 flex-1 font-medium">{{ toast.message }}</p>
          <button
            type="button"
            class="grid size-6 shrink-0 place-items-center rounded-lg text-slate-500 transition hover:bg-black/[0.06] hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            aria-label="Cerrar aviso"
            @click="dismiss(toast.id)"
          >
            <X class="size-3.5" aria-hidden="true" />
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
</style>
