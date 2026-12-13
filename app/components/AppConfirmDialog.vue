<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { TriangleAlert } from '@lucide/vue'

/**
 * In-app replacement for `window.confirm()`.
 *
 * Rendered once from `app.vue`. The triggering page awaits `useConfirm().ask()`,
 * so the destructive action only runs when this component resolves `true`.
 * Cancel has the initial focus on purpose: pressing Enter must not delete.
 */
const { state, answer } = useConfirm()

const panel = ref<HTMLElement | null>(null)
let previousActive: HTMLElement | null = null
let previousOverflow = ''

function focusableElements(): HTMLElement[] {
  const root = panel.value
  if (!root) return []
  return Array.from(
    root.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  )
}

function onDocumentKeydown(event: KeyboardEvent): void {
  if (!state.value.open) return

  if (event.key === 'Escape') {
    event.preventDefault()
    answer(false)
    return
  }

  if (event.key !== 'Tab') return
  const elements = focusableElements()
  if (elements.length === 0) return

  const first = elements[0]!
  const last = elements[elements.length - 1]!
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

watch(
  () => state.value.open,
  async (open) => {
    if (open) {
      previousActive =
        document.activeElement instanceof HTMLElement ? document.activeElement : null
      previousOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      document.addEventListener('keydown', onDocumentKeydown)
      await nextTick()
      panel.value?.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    } else {
      document.removeEventListener('keydown', onDocumentKeydown)
      document.body.style.overflow = previousOverflow
      if (previousActive?.isConnected) previousActive.focus()
      previousActive = null
    }
  },
)

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onDocumentKeydown)
  document.body.style.overflow = previousOverflow
})

const confirmVariant = computed(() => (state.value.tone === 'danger' ? 'danger' : 'primary'))
</script>

<template>
  <Teleport to="body">
    <Transition name="confirm">
      <div
        v-if="state.open"
        class="fixed inset-0 z-[80] flex items-end justify-center bg-slate-950/55 p-4 backdrop-blur-sm sm:items-center"
        @click.self="answer(false)"
      >
        <div
          ref="panel"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          :aria-describedby="state.message ? 'confirm-dialog-message' : undefined"
          class="relative w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/25"
        >
          <div
            aria-hidden="true"
            class="h-1.5 w-full"
            :class="
              state.tone === 'danger'
                ? 'bg-gradient-to-r from-red-700 via-red-500 to-amber-400'
                : 'bg-gradient-to-r from-emerald-700 to-emerald-400'
            "
          />

          <div class="p-5 sm:p-6">
            <div class="flex items-start gap-3">
              <span
                class="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl"
                :class="
                  state.tone === 'danger'
                    ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/20'
                    : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
                "
              >
                <TriangleAlert class="size-4" aria-hidden="true" />
              </span>
              <div class="min-w-0">
                <h2 id="confirm-dialog-title" class="text-base font-semibold text-slate-900">
                  {{ state.title }}
                </h2>
                <p
                  v-if="state.message"
                  id="confirm-dialog-message"
                  class="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-600"
                >
                  {{ state.message }}
                </p>
              </div>
            </div>

            <div class="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <AppButton
                variant="secondary"
                data-autofocus
                data-testid="confirm-dialog-cancel"
                @click="answer(false)"
              >
                {{ state.cancelLabel }}
              </AppButton>
              <AppButton
                :variant="confirmVariant"
                data-testid="confirm-dialog-confirm"
                @click="answer(true)"
              >
                {{ state.confirmLabel }}
              </AppButton>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.confirm-enter-active,
.confirm-leave-active {
  transition: opacity 0.16s ease;
}

.confirm-enter-from,
.confirm-leave-to {
  opacity: 0;
}
</style>
