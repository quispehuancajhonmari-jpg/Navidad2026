<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'
import { CheckCircle2, Download, RefreshCw, WifiOff, X } from '@lucide/vue'
import { resolveUpdatePrompt, shouldShowInstallPrompt } from '../../shared/utils/pwa'

/**
 * Global PWA chrome: update prompt, install banner, offline-ready toast and a
 * connectivity indicator.
 *
 * `$pwa` only exists on the client (`@vite-pwa/nuxt` disables it in dev), so
 * the component reads it inside `onMounted` and renders nothing while `mounted`
 * is false. Updates are always user-initiated: the service worker stays in
 * `waiting` until "Actualizar" is pressed.
 */
const mounted = ref(false)
const pwa = shallowRef<any>(null)
const updateDismissed = ref(false)
const installDismissed = ref(false)
const offlineReadyVisible = ref(false)
const online = ref(true)
let toastTimer: ReturnType<typeof setTimeout> | null = null

const route = useRoute()
const onLogin = computed(() => route.path === '/login')

const { presentationActive } = usePresentationActivity()

const needRefresh = computed(() => Boolean(pwa.value?.needRefresh))
const offlineReady = computed(() => Boolean(pwa.value?.offlineReady))
const installAvailable = computed(() => Boolean(pwa.value?.showInstallPrompt))
const installed = computed(() => pwa.value?.isPWAInstalled === true)

const updateState = computed(() =>
  resolveUpdatePrompt({
    needRefresh: needRefresh.value,
    presentationActive: presentationActive.value,
    dismissed: updateDismissed.value,
  }),
)

const showInstall = computed(
  () =>
    !onLogin.value &&
    shouldShowInstallPrompt({
      available: installAvailable.value,
      installed: installed.value,
      dismissed: installDismissed.value,
    }),
)

function applyUpdate(): void {
  void pwa.value?.updateServiceWorker?.(true)
}

function dismissUpdate(): void {
  // Only hides the banner for this visit: the waiting worker is kept so the
  // update can be applied later without forcing a reload now.
  updateDismissed.value = true
}

function installApp(): void {
  void pwa.value?.install?.()
}

function dismissInstall(): void {
  // Session-only. `cancelInstall()` persists the library opt-out key, which
  // also disables the native prompt (and therefore the login CTA) forever.
  installDismissed.value = true
}

function syncOnline(): void {
  online.value = navigator.onLine
}

onMounted(() => {
  const { $pwa } = useNuxtApp() as { $pwa?: unknown }
  pwa.value = $pwa ?? null
  mounted.value = true

  syncOnline()
  window.addEventListener('online', syncOnline)
  window.addEventListener('offline', syncOnline)

  watch(
    offlineReady,
    (ready) => {
      if (!ready) return
      offlineReadyVisible.value = true
      if (toastTimer) clearTimeout(toastTimer)
      toastTimer = setTimeout(() => {
        offlineReadyVisible.value = false
      }, 6000)
    },
    { immediate: true },
  )
})

onUnmounted(() => {
  window.removeEventListener('online', syncOnline)
  window.removeEventListener('offline', syncOnline)
  if (toastTimer) clearTimeout(toastTimer)
})
</script>

<template>
  <div
    v-if="mounted"
    class="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-4"
  >
    <div
      v-if="!online"
      class="pointer-events-auto flex w-full max-w-md items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50/95 px-4 py-2.5 text-sm font-medium text-amber-900 shadow-lg"
      role="status"
    >
      <WifiOff class="size-4 shrink-0" aria-hidden="true" />
      <span>Sin conexión. Algunas acciones no estarán disponibles.</span>
    </div>

    <div
      v-if="updateState === 'prompt'"
      class="pointer-events-auto flex w-full max-w-md flex-col gap-3 rounded-2xl border border-emerald-300 bg-white/95 px-4 py-3.5 shadow-xl shadow-emerald-950/10 backdrop-blur-sm sm:flex-row sm:items-center"
      role="status"
      aria-live="polite"
    >
      <span
        class="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20"
      >
        <RefreshCw class="size-4" aria-hidden="true" />
      </span>
      <div class="min-w-0 flex-1">
        <p class="text-sm font-semibold text-slate-900">Nueva versión disponible</p>
        <p class="text-xs text-slate-500">Actualiza para recibir las últimas mejoras.</p>
      </div>
      <div class="flex shrink-0 items-center gap-1.5">
        <AppButton size="sm" @click="applyUpdate">Actualizar</AppButton>
        <button
          type="button"
          class="grid size-8 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          aria-label="Recordar más tarde"
          @click="dismissUpdate"
        >
          <X class="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>

    <div
      v-if="updateState === 'deferred'"
      class="pointer-events-auto flex w-full max-w-md items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/95 px-4 py-2.5 text-xs font-medium text-emerald-900 shadow-lg"
      role="status"
      aria-live="polite"
    >
      <RefreshCw class="size-3.5 shrink-0" aria-hidden="true" />
      <span>Hay una actualización lista. Podrás aplicarla cuando termines la ruleta.</span>
    </div>

    <div
      v-if="showInstall"
      class="pointer-events-auto flex w-full max-w-md flex-col gap-3 rounded-2xl border border-amber-300/80 bg-white/95 px-4 py-3.5 shadow-xl shadow-emerald-950/10 backdrop-blur-sm sm:flex-row sm:items-center"
      role="status"
    >
      <span
        class="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-600/20"
      >
        <Download class="size-4" aria-hidden="true" />
      </span>
      <div class="min-w-0 flex-1">
        <p class="text-sm font-semibold text-slate-900">Instala Amigo Secreto</p>
        <p class="text-xs text-slate-500">
          Añádelo a tu pantalla de inicio para abrirlo como una app.
        </p>
      </div>
      <div class="flex shrink-0 items-center gap-1.5">
        <AppButton size="sm" variant="festive" @click="installApp">Instalar</AppButton>
        <button
          type="button"
          class="grid size-8 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          aria-label="Ahora no"
          @click="dismissInstall"
        >
          <X class="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>

    <div
      v-if="offlineReadyVisible"
      class="pointer-events-auto flex w-full max-w-md items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/95 px-4 py-2.5 text-xs font-medium text-emerald-900 shadow-lg"
      role="status"
      aria-live="polite"
    >
      <CheckCircle2 class="size-3.5 shrink-0" aria-hidden="true" />
      <span>Listo para usarse sin conexión.</span>
    </div>
  </div>
</template>
