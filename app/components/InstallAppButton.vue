<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import { Download, AlertTriangle, ShieldCheck, X, CheckCircle2, ExternalLink } from '@lucide/vue'
import { resolveInstallCta } from '../../shared/utils/pwa'
import { useRouter } from '#app'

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
 *
 * The security warning is ONLY shown on the login screen (unauthenticated users).
 * Once logged in, the install button behaves normally without the warning.
 */
const router = useRouter()
// useAuthUser is auto-imported by Nuxt
const user = useAuthUser()
const mounted = ref(false)
const pwa = shallowRef<ReturnType<typeof useNuxtApp>['$pwa'] | null>(null)
const android = ref(false)
const installing = ref(false)
const helpVisible = ref(false)
/** The native prompt was already answered (installed or dismissed). */
const answered = ref(false)
/** Show security warning modal before installation (only for unauthenticated users) */
const showSecurityWarning = ref(false)

const isLoggedIn = computed(() => !!user.value)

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
  // Only show security warning for unauthenticated users (login screen)
  if (!isLoggedIn.value) {
    showSecurityWarning.value = true
  } else {
    // For logged-in users, go directly to install
    await confirmInstall()
  }
}

async function confirmInstall(): Promise<void> {
  showSecurityWarning.value = false
  installing.value = true
  try {
    const choice = await pwa.value?.install()
    helpVisible.value = !choice
    answered.value = choice !== undefined
  } finally {
    installing.value = false
  }
}

function cancelInstall(): void {
  showSecurityWarning.value = false
}

function goToSecurityTips(): void {
  showSecurityWarning.value = false
  router.push('/security-tips')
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

  <!-- Security Warning Modal -->
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="showSecurityWarning" class="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" @click.self="cancelInstall">
        <div class="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-emerald-200 bg-white shadow-2xl">
          <!-- Festive header stripe -->
          <div class="h-1.5 bg-gradient-to-r from-red-500 via-amber-400 to-emerald-500" aria-hidden="true" />

          <div class="p-6 sm:p-8 space-y-6">
            <!-- Header -->
            <div class="flex items-start gap-3">
              <span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 ring-2 ring-amber-300/50">
                <AlertTriangle class="size-6" aria-hidden="true" />
              </span>
              <div>
                <h3 class="text-lg font-semibold text-slate-900">¡Antes de comenzar, un pequeño aviso de seguridad!</h3>
                <p class="mt-1 text-sm text-slate-600">
                  En estas fechas queremos que lo más importante sea compartir, disfrutar y vivir la alegría de la Navidad.
                </p>
              </div>
            </div>

            <!-- Security context -->
            <div class="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-3">
              <p class="text-sm text-amber-900">
                Ante los recientes incidentes de ciberseguridad registrados en nuestro país, queremos compartir contigo algunas recomendaciones para que disfrutes de esta experiencia con tranquilidad.
              </p>
              <p class="text-sm text-amber-900 font-medium">
                Esta aplicación tiene un propósito exclusivamente visual e informativo, diseñado para facilitar la participación en nuestro sorteo de Amigo Secreto.
              </p>
            </div>

            <!-- What we DON'T ask -->
            <div class="space-y-3">
              <h4 class="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <ShieldCheck class="size-4 text-emerald-600" aria-hidden="true" />
                ¡Tu tranquilidad es importante! Ten en cuenta lo siguiente:
              </h4>
              <ul class="space-y-2 pl-4">
                <li class="flex items-start gap-2 text-sm text-slate-700">
                  <CheckCircle2 class="size-4 shrink-0 text-emerald-600 mt-0.5" aria-hidden="true" />
                  No solicitaremos contraseñas ni información personal confidencial.
                </li>
                <li class="flex items-start gap-2 text-sm text-slate-700">
                  <CheckCircle2 class="size-4 shrink-0 text-emerald-600 mt-0.5" aria-hidden="true" />
                  Nunca te pediremos códigos de verificación, autenticación u OTP.
                </li>
                <li class="flex items-start gap-2 text-sm text-slate-700">
                  <CheckCircle2 class="size-4 shrink-0 text-emerald-600 mt-0.5" aria-hidden="true" />
                  No solicitaremos datos bancarios.
                </li>
                <li class="flex items-start gap-2 text-sm text-slate-700">
                  <CheckCircle2 class="size-4 shrink-0 text-emerald-600 mt-0.5" aria-hidden="true" />
                  No necesitamos acceso a tu cámara, micrófono, contactos, ubicación ni archivos personales.
                </li>
              </ul>
            </div>

            <!-- Installation info -->
            <div class="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
              <h4 class="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Download class="size-4 text-slate-600" aria-hidden="true" />
                Sobre la instalación
              </h4>
              <p class="text-sm text-slate-700">
                Instalar esta aplicación es <strong>completamente opcional</strong>. Se ofrece únicamente para facilitar el acceso desde tu dispositivo.
                Puedes utilizar todas las funcionalidades directamente desde tu navegador, sin necesidad de instalar nada.
              </p>
            </div>

            <!-- Domain verification -->
            <div class="rounded-xl bg-red-50 border border-red-200 p-4 space-y-3">
              <h4 class="flex items-center gap-2 text-sm font-semibold text-red-800">
                <ExternalLink class="size-4" aria-hidden="true" />
                Antes de continuar, verifica que te encuentras en nuestro dominio oficial:
              </h4>
              <code class="block text-sm font-mono text-red-700 bg-red-100 px-3 py-2 rounded-lg break-all">
                https://sorteonavidad.error418dev.online
              </code>
              <p class="text-xs text-red-700">
                Si tienes alguna duda o no estás seguro de continuar, puedes cancelar la instalación y seguir disfrutando del sorteo desde el navegador con total normalidad.
              </p>
            </div>

            <!-- Security tips link -->
            <div class="rounded-xl bg-emerald-50 border border-emerald-200 p-4 space-y-3">
              <div class="flex items-center gap-2">
                <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                  <ShieldCheck class="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p class="text-sm font-semibold text-emerald-800">🛡️ Un pequeño regalo para tu seguridad</p>
                  <p class="text-xs text-emerald-700 mt-0.5">
                    Queremos aprovechar esta ocasión para compartir contigo una pequeña guía con recomendaciones para reconocer posibles engaños, proteger tus cuentas y cuidar tu información personal.
                  </p>
                </div>
              </div>
              <p class="text-sm text-emerald-700">
                Te invitamos a dedicar unos minutos a leerla:
              </p>
              <button
                type="button"
                @click="goToSecurityTips"
                class="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors"
              >
                <ExternalLink class="size-4" aria-hidden="true" />
                🎄 LEER CONSEJOS DE SEGURIDAD
              </button>
              <p class="text-xs text-emerald-600 text-center">
                Tu seguridad y confianza también forman parte de esta celebración.
              </p>
            </div>

            <!-- Closing message -->
            <p class="text-center text-sm text-slate-600 pt-2 border-t border-slate-100">
              ¡Disfruta del sorteo y que tengas unas felices fiestas! 🎅
            </p>

            <!-- Action buttons -->
            <div class="flex flex-col sm:flex-row gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                @click="cancelInstall"
                class="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition-colors"
              >
                <X class="size-4" aria-hidden="true" />
                Cancelar
              </button>
              <button
                type="button"
                @click="confirmInstall"
                :disabled="installing"
                class="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download v-if="!installing" class="size-4" aria-hidden="true" />
                <span class="flex items-center justify-center" v-if="installing">
                  <svg class="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Instalando...
                </span>
                Continuar con la instalación
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>