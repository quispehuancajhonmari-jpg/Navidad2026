<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import { Download } from '@lucide/vue'
import { resolveInstallCta } from '../../shared/utils/pwa'

/**
 * Install call to action for the login screen (Android).
 *
 * `beforeinstallprompt` is the only way to open the native installation flow.
 * Tapping the button always tries that prompt first, so the browser's install
 * dialog opens directly. The manual Chrome steps are only revealed when the
 * browser has no prompt to show (WebView, desktop, already installed), never
 * as the default outcome.
 * On desktop/iOS without a native prompt nothing is rendered.
 *
 * `$pwa` is a reactive object: its refs are unwrapped, so read
 * `$pwa.showInstallPrompt` (never `.value`).
 */
const mounted = ref(false)
const pwa = shallowRef<ReturnType<typeof useNuxtApp>['$pwa'] | null>(null)
const android = ref(false)
const installing = ref(false)
const helpVisible = ref(false)
/** The native prompt was already answered (installed or dismissed). */
const answered = ref(false)

const installable = computed(() => Boolean(pwa.value?.showInstallPrompt))
const installed = computed(() => pwa.value?.isPWAInstalled === true)

const ctaState = computed(() =>
  resolveInstallCta({
    mounted: mounted.value,
    installed: installed.value,
    installable: installable.value,
    android: android.value,
  }),
)

async function onInstall(): Promise<void> {
  installing.value = true
  try {
    // Always attempt the native prompt, even from the `help` state: a stale
    // render must not turn a tap into a help screen when the browser can
    // install. `install()` returns `undefined` only when there is no prompt at
    // all, and that is the single case where the manual steps are useful.
    const choice = await pwa.value?.install()
    helpVisible.value = !choice
    answered.value = choice !== undefined
  } finally {
    installing.value = false
  }
}

onMounted(() => {
  const { $pwa } = useNuxtApp()
  pwa.value = $pwa ?? null
  android.value = /Android/i.test(navigator.userAgent)
  mounted.value = true
})
</script>

<template>
  <div v-if="(ctaState !== 'hidden' && !answered) || (mounted && installed)" class="mt-6">
    <div class="flex items-center gap-3" aria-hidden="true">
      <span class="h-px flex-1 bg-slate-200" />
      <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">o</span>
      <span class="h-px flex-1 bg-slate-200" />
    </div>

    <p
      v-if="mounted && installed"
      class="mt-4 text-center text-xs font-medium text-emerald-700"
    >
      App instalada en este dispositivo.
    </p>

    <template v-else>
      <AppButton
        class="mt-4"
        variant="secondary"
        block
        :loading="installing"
        @click="onInstall"
      >
        <Download v-if="!installing" class="size-4" aria-hidden="true" />
        {{ ctaState === 'install' ? 'Descargar app' : 'Cómo instalar la app' }}
      </AppButton>

      <p v-if="ctaState === 'install'" class="mt-2 text-center text-xs text-slate-500">
        Añádela a tu pantalla de inicio y ábrela como una app.
      </p>

      <AppAlert
        v-if="helpVisible && ctaState === 'help'"
        class="mt-3 text-left"
        variant="info"
        title="Instalar en Android"
      >
        <ol class="list-decimal space-y-1 pl-4">
          <li>Abre el menú de Chrome (los tres puntos).</li>
          <li>Toca «Instalar aplicación» o «Añadir a pantalla de inicio».</li>
          <li>Confirma y la app se abrirá como una aplicación.</li>
        </ol>
      </AppAlert>
    </template>
  </div>
</template>
