<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { Gift, PartyPopper, RefreshCw, Sparkles, TriangleAlert } from '@lucide/vue'
import type { ParticipantEventState } from '../../../shared/types/presentation'
import { isPresentationActivePhase } from '../../../shared/utils/pwa'

/**
 * Vista del participante (Fase 5): estado del evento, ruleta individual y
 * resultado propio.
 *
 * - El estado lo resuelve el servidor a partir de la sesión: nunca se pide
 *   el resultado de otro participante.
 * - La máquina de estados está persistida, así que una desconexión a mitad de
 *   ruleta se recupera: al volver, el servidor recalcula la fase a partir de
 *   `reveal_at` y la pantalla continúa donde correspondía.
 * - Realtime solo avisa de cambios (señales no sensibles) y la pantalla
 *   vuelve a pedir su estado; si Realtime no está disponible, el sondeo
 *   periódico hace el mismo trabajo.
 *
 * Nota de implementación: la recarga usa `$fetch` y no `useAsyncData.refresh()`
 * a propósito. `useAsyncData` cancela la petición en vuelo cuando llega otra
 * (`dedupe: 'cancel'`) y descarta su respuesta, de modo que con el sondeo
 * periódico y la señal de tiempo real las respuestas buenas se perdían y la
 * pantalla se quedaba en `spinning` para siempre. Aquí cada recarga se
 * aplica sí o sí y nunca hay dos en vuelo a la vez.
 */

const route = useRoute()
const eventId = route.params.id as string

useHead({ title: 'Mi ruleta' })

const requestFetch = useRequestFetch()
const { data: initial, error: initialError } = await useAsyncData(
  `participant-presentation-${eventId}`,
  () => requestFetch<ParticipantEventState>(`/api/participant/events/${eventId}/presentation`),
)

/** Estado vivo de la presentación (el servidor es la autoridad). */
const state = ref<ParticipantEventState | null>(initial.value ?? null)
const loadError = ref('')

const phase = computed(() => state.value?.phase ?? 'waiting')
const eventStatus = computed(() => state.value?.event.status ?? 'draft')

// Mientras la ruleta está lista o girando, PwaManager no muestra el aviso de
// actualización para no tapar el botón ni la animación.
const { setPresentationActive } = usePresentationActivity()
watch(
  phase,
  (value) => setPresentationActive(isPresentationActivePhase(value)),
  { immediate: true },
)

/** Deriva entre el reloj del navegador y el del servidor. */
const clockOffset = ref(0)
watch(
  state,
  (next) => {
    if (next?.serverTime) {
      clockOffset.value = new Date(next.serverTime).getTime() - Date.now()
    }
  },
  { immediate: true },
)

const now = ref(Date.now())
const remainingMs = computed(() => {
  const revealAt = state.value?.presentation?.revealAt
  if (!revealAt || phase.value !== 'spinning') return 0
  return Math.max(0, new Date(revealAt).getTime() - (now.value + clockOffset.value))
})
const remainingSeconds = computed(() => Math.ceil(remainingMs.value / 1000))

const spinning = ref(false)
const spinError = ref('')

/**
 * Recarga el estado propio.
 *
 * Nunca hay dos recargas simultáneas: si una está en vuelo, la nueva se
 * descarta (la siguiente señal o el siguiente tick del sondeo la repetirán).
 * Así la respuesta que llega siempre se aplica.
 */
let inFlight = false
async function reloadState(): Promise<void> {
  if (inFlight) return
  inFlight = true
  try {
    const next = await $fetch<ParticipantEventState>(
      `/api/participant/events/${eventId}/presentation`,
    )
    state.value = next
    loadError.value = ''
  } catch (e: any) {
    loadError.value =
      e?.data?.statusMessage || e?.statusMessage || 'No se pudo actualizar tu ruleta'
  } finally {
    inFlight = false
  }
}

async function onSpin() {
  spinning.value = true
  spinError.value = ''
  try {
    const next = await $fetch<ParticipantEventState>(
      `/api/participant/events/${eventId}/spin`,
      { method: 'POST' },
    )
    state.value = next
  } catch (e: any) {
    spinError.value = e?.data?.statusMessage || e?.statusMessage || 'No se pudo iniciar la ruleta'
  } finally {
    spinning.value = false
  }
}

async function onRefresh() {
  await reloadState()
}

// Cuando la cuenta atrás llega a cero, el servidor confirma la revelación.
watch(remainingMs, (value, previous) => {
  if (previous > 0 && value === 0 && phase.value === 'spinning') {
    void reloadState()
  }
})

// Señales de tiempo real: solo avisan de que algo cambió.
const { connected } = useEventSignals(eventId, () => {
  void reloadState()
})

let ticker: ReturnType<typeof setInterval> | null = null
let poller: ReturnType<typeof setInterval> | null = null

function onFocus() {
  void reloadState()
}

function onVisibilityChange() {
  if (document.visibilityState === 'visible') void reloadState()
}

onMounted(() => {
  ticker = setInterval(() => {
    now.value = Date.now()
  }, 250)
  // Fallback por refetch: cubre la pérdida de señales y los cortes de red.
  poller = setInterval(() => {
    void reloadState()
  }, 4000)
  window.addEventListener('focus', onFocus)
  document.addEventListener('visibilitychange', onVisibilityChange)
})

onUnmounted(() => {
  setPresentationActive(false)
  if (ticker) clearInterval(ticker)
  if (poller) clearInterval(poller)
  window.removeEventListener('focus', onFocus)
  document.removeEventListener('visibilitychange', onVisibilityChange)
})

const phaseTitle = computed(() => {
  switch (phase.value) {
    case 'waiting':
      return 'Todavía no hay sorteo en curso'
    case 'pending':
      return 'Preparando la revelación…'
    case 'ready':
      return '¡Tu ruleta está lista!'
    case 'spinning':
      return 'Girando…'
    case 'revealed':
      return '¡Ya tienes tu resultado!'
    default:
      return 'Tu ruleta'
  }
})

const phaseDescription = computed(() => {
  switch (phase.value) {
    case 'waiting':
      return 'Cuando el administrador ejecute el sorteo, tu ruleta aparecerá aquí.'
    case 'pending':
      return 'El administrador todavía no ha iniciado la presentación. Esta pantalla se actualiza sola.'
    case 'ready':
      return 'Gira tu ruleta cuando quieras: solo tú ves el resultado.'
    case 'spinning':
      return 'Si te cortas la conexión, no pasa nada: al volver continuarás donde lo dejaste.'
    case 'revealed':
      return 'Este es tu resultado. Solo tú puedes verlo.'
    default:
      return ''
  }
})
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      badge="Mi sorteo"
      :title="phaseTitle"
      :highlight="state?.event.name"
      :description="phaseDescription"
    />

    <AppAlert
      v-if="initialError || loadError"
      variant="error"
      title="No se pudo cargar tu ruleta"
    >
      {{
        (initialError as { data?: { message?: string } })?.data?.message ||
        (initialError as Error)?.message ||
        loadError
      }}
    </AppAlert>

    <div
      v-if="state"
      class="stagger-1 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-900/10 bg-white/90 px-4 py-2.5 text-xs text-slate-600 shadow-sm"
    >
      <span class="flex items-center gap-2">
        <span
          class="h-2 w-2 rounded-full"
          :class="connected ? 'bg-emerald-500' : 'bg-amber-500'"
          aria-hidden="true"
        />
        <span v-if="connected">Conectado en tiempo real</span>
        <span v-else>Actualizando automáticamente</span>
      </span>
      <span class="flex items-center gap-2">
        <span class="capitalize">Estado del evento: {{ eventStatus }}</span>
        <button
          type="button"
          class="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-emerald-700 transition hover:bg-emerald-50"
          data-testid="refresh-presentation"
          @click="onRefresh"
        >
          <RefreshCw class="size-3.5" aria-hidden="true" />
          Actualizar
        </button>
      </span>
    </div>

    <section
      v-if="state"
      class="stagger-2 relative overflow-hidden rounded-2xl border border-amber-300/50 bg-white/95 p-5 shadow-sm sm:p-8"
    >
      <div aria-hidden="true" class="candy-stripe absolute inset-x-0 top-0 h-1.5" />

      <!-- Ruleta -->
      <div class="flex flex-col items-center gap-6">
        <DrawRoulette
          :spinning="phase === 'spinning'"
          :label="state.participant.displayName"
          :caption="
            phase === 'spinning'
              ? `Te faltan ${remainingSeconds} s para la revelación`
              : ''
          "
        />

        <!-- Revelación -->
        <div
          v-if="phase === 'revealed' && state.result"
          class="reveal-box w-full rounded-2xl border border-emerald-300 bg-gradient-to-br from-emerald-50 via-amber-50/60 to-red-50/50 p-6 text-center"
          data-testid="participant-result"
        >
          <PartyPopper class="mx-auto size-7 text-emerald-600" aria-hidden="true" />
          <p class="mt-2 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">
            Debes regalar a
          </p>
          <p class="mt-1 text-3xl font-bold text-slate-900" data-testid="participant-receiver">
            {{ state.result.receiverDisplayName }}
          </p>
          <p class="mt-3 text-sm text-slate-600">
            Guarda el secreto y prepara su regalo 🎁
          </p>
        </div>

        <AppAlert v-if="spinError" variant="error" title="No se pudo iniciar la ruleta">
          {{ spinError }}
        </AppAlert>

        <!-- Acciones -->
        <div v-if="phase === 'ready'" class="w-full max-w-sm">
          <AppButton
            variant="festive"
            block
            :loading="spinning"
            data-testid="spin-button"
            @click="onSpin"
          >
            <Sparkles class="size-4" aria-hidden="true" />
            Girar mi ruleta
          </AppButton>
          <p class="mt-2 text-center text-xs text-slate-500">
            Solo se muestra tu propio resultado.
          </p>
        </div>

        <div
          v-else-if="phase === 'pending' || phase === 'waiting'"
          class="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <TriangleAlert class="size-4 shrink-0" aria-hidden="true" />
          <span>
            {{
              phase === 'waiting'
                ? 'Todavía no hay un sorteo vigente para este evento.'
                : 'La presentación se ha preparado: en cuanto empiece podrás girar tu ruleta.'
            }}
          </span>
        </div>

        <div
          v-else-if="phase === 'spinning'"
          class="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
          data-testid="spinning-hint"
        >
          <RefreshCw class="size-4 shrink-0 animate-spin" aria-hidden="true" />
          <span>Tu resultado se revelará en {{ remainingSeconds }} s. No cierres esta página.</span>
        </div>

        <div
          v-if="eventStatus === 'finished'"
          class="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600"
        >
          <Gift class="size-4 shrink-0" aria-hidden="true" />
          <span>El evento ya ha terminado. Gracias por participar.</span>
        </div>
      </div>
    </section>

    <LoadingSpinner
      v-else-if="!initialError && !loadError"
      label="Cargando tu ruleta…"
    />
  </div>
</template>
