<script setup lang="ts">
import {
  ArrowRight,
  CalendarHeart,
  Check,
  Gift,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Snowflake,
  Sparkles,
  TreePine,
  UserRound,
} from '@lucide/vue'
import type { ParticipantEventSummary } from '../../shared/types/presentation'
import { apiErrorMessage } from '../../shared/utils/api-error'

useHead({ title: 'Inicio' })

const user = useAuthUser()
const isAdmin = computed(() => user.value?.accountType === 'admin')

// Eventos del participante: el servidor los resuelve a partir de la sesión.
const requestFetch = useRequestFetch()
const eventsData = await useAsyncData('participant-events', async () => {
  if (isAdmin.value) return { events: [] as ParticipantEventSummary[] }
  return await requestFetch<{ events: ParticipantEventSummary[] }>('/api/participant/events')
})
const myEvents = computed(() => eventsData.data.value?.events ?? [])
const loadingEvents = computed(() => eventsData.pending.value)
const eventsError = computed(() =>
  eventsData.error.value
    ? apiErrorMessage(eventsData.error.value, 'No se pudieron cargar tus eventos')
    : '',
)

const justRefreshed = ref(false)
const christmasBadge = ref('')

onMounted(() => {
  const now = new Date()
  const year = now.getMonth() === 11 && now.getDate() > 25 ? now.getFullYear() + 1 : now.getFullYear()
  const xmas = new Date(year, 11, 25)
  const diffDays = Math.ceil((xmas.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  if (diffDays <= 0) {
    christmasBadge.value = '¡Feliz Navidad!'
  } else if (diffDays === 1) {
    christmasBadge.value = '¡Mañana es Navidad!'
  } else {
    christmasBadge.value = `Faltan ${diffDays} días para Navidad`
  }
})

async function refreshEvents() {
  await eventsData.refresh()
  justRefreshed.value = true
  setTimeout(() => {
    justRefreshed.value = false
  }, 1500)
}

function eventStepIndex(event: ParticipantEventSummary): number {
  if (event.phase === 'revealed') return 3
  if (event.phase === 'ready' || event.phase === 'spinning' || event.phase === 'pending') return 2
  return 1
}
</script>

<template>
  <div class="space-y-6">
    <!-- Banner de bienvenida festivo -->
    <header
      class="stagger-1 relative overflow-hidden rounded-3xl border border-amber-200/40 bg-gradient-to-br from-[#071f1b] via-[#0e3029] to-[#280d14] p-6 text-white shadow-lg shadow-emerald-950/15 sm:p-8"
    >
      <!-- Adornos sutiles de fondo -->
      <Snowflake
        aria-hidden="true"
        class="spin-slow pointer-events-none absolute -right-6 -top-6 size-32 text-white/[0.06]"
      />
      <TreePine
        aria-hidden="true"
        class="pointer-events-none absolute -bottom-4 right-12 size-24 text-emerald-300/[0.07]"
      />

      <div class="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <span
              class="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/30 bg-emerald-400/15 px-3 py-1 text-xs font-semibold text-emerald-200"
            >
              <ShieldCheck class="size-3.5 text-amber-300" aria-hidden="true" />
              Sesión iniciada
            </span>
            <span
              v-if="christmasBadge"
              class="inline-flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-200"
            >
              <CalendarHeart class="size-3.5 text-amber-300" aria-hidden="true" />
              {{ christmasBadge }}
            </span>
          </div>

          <h1 class="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            ¡Hola,
            <span class="text-amber-300">{{ user?.displayName || user?.username }}</span>!
          </h1>
          <p class="mt-1.5 max-w-2xl text-sm leading-relaxed text-emerald-100/80">
            {{
              isAdmin
                ? 'Desde aquí puedes entrar al panel de administración y gestionar familias, participantes, eventos y sorteos.'
                : 'Consulta tu evento, gira tu ruleta individual y descubre a quién regalas cuando empiece la presentación.'
            }}
          </p>
        </div>

        <div
          aria-hidden="true"
          class="hidden shrink-0 items-center justify-center sm:flex"
        >
          <SantaClaus mood="greeting" class="h-24 w-24" />
        </div>
      </div>
    </header>

    <!-- Identidad y siguiente paso -->
    <section class="grid gap-4 sm:grid-cols-2">
      <!-- Tarjeta Identidad -->
      <article
        class="stagger-2 group relative overflow-hidden rounded-2xl border border-emerald-900/10 bg-white/95 p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
      >
        <div
          aria-hidden="true"
          class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-600 to-emerald-400"
        />

        <div class="flex items-center gap-2.5 text-sm font-semibold text-slate-900">
          <span
            class="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/15"
          >
            <component :is="isAdmin ? ShieldCheck : UserRound" class="size-4" aria-hidden="true" />
          </span>
          <span>Identidad</span>
        </div>

        <dl class="mt-4 space-y-2.5 text-sm">
          <div class="flex items-center justify-between gap-4 border-b border-slate-100 pb-2">
            <dt class="text-slate-500">Usuario</dt>
            <dd class="font-medium text-slate-900">{{ user?.username }}</dd>
          </div>
          <div class="flex items-center justify-between gap-4 border-b border-slate-100 pb-2">
            <dt class="text-slate-500">Nombre</dt>
            <dd class="font-medium text-slate-900">{{ user?.displayName || '—' }}</dd>
          </div>
          <div class="flex items-center justify-between gap-4 border-b border-slate-100 pb-2">
            <dt class="text-slate-500">Rol</dt>
            <dd>
              <StatusBadge
                kind="accountType"
                :value="isAdmin ? 'admin' : 'participant'"
                data-testid="user-role"
              />
            </dd>
          </div>
          <div class="flex items-center justify-between gap-4">
            <dt class="text-slate-500">Estado</dt>
            <dd>
              <StatusBadge
                kind="account"
                :value="user?.status ?? 'active'"
                data-testid="user-status"
              />
            </dd>
          </div>
        </dl>
      </article>

      <!-- Administradores: acceso directo al panel -->
      <article
        v-if="isAdmin"
        class="stagger-3 group relative overflow-hidden rounded-2xl border border-amber-300/50 bg-white/95 p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
      >
        <div
          aria-hidden="true"
          class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-400 via-red-500 to-emerald-600"
        />

        <div class="flex items-center gap-2.5 text-sm font-semibold text-slate-900">
          <span
            class="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-600/20"
          >
            <Sparkles class="size-4" aria-hidden="true" />
          </span>
          <span>Panel de administración</span>
        </div>

        <p class="mt-3 text-sm leading-relaxed text-slate-600">
          Gestiona familias, participantes, eventos, sorteos y la presentación individual desde un
          único lugar.
        </p>

        <NuxtLink
          to="/admin"
          class="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          Abrir panel
          <ArrowRight class="size-4" aria-hidden="true" />
        </NuxtLink>
      </article>

      <!-- Participantes: cómo funciona -->
      <article
        v-else
        class="stagger-3 relative overflow-hidden rounded-2xl border border-red-900/10 bg-white/95 p-5 shadow-sm"
      >
        <div
          aria-hidden="true"
          class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-red-700 via-red-500 to-amber-400"
        />

        <div class="flex items-center gap-2.5 text-sm font-semibold text-slate-900">
          <span
            class="flex h-8 w-8 items-center justify-center rounded-xl bg-red-50 text-red-700 ring-1 ring-red-600/15"
          >
            <KeyRound class="size-4" aria-hidden="true" />
          </span>
          <span>Cómo funciona</span>
        </div>

        <ol class="mt-3 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
          <li>Un administrador te inscribe en el evento de este año.</li>
          <li>Cuando empiece la presentación, gira tu ruleta.</li>
          <li>Solo tú ves a quién te toca regalar.</li>
        </ol>
      </article>
    </section>

    <!-- Sección Mi sorteo (participantes) -->
    <section
      v-if="!isAdmin"
      class="stagger-4 relative overflow-hidden rounded-2xl border border-amber-300/50 bg-white/95 p-5 shadow-sm sm:p-6"
    >
      <!-- Borde superior tipo bastón de caramelo -->
      <div aria-hidden="true" class="candy-stripe absolute inset-x-0 top-0 h-1.5" />

      <div class="flex items-start justify-between gap-3">
        <div class="flex items-start gap-3">
          <div
            class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-700 ring-1 ring-red-600/15"
          >
            <Gift class="size-5" aria-hidden="true" />
          </div>
          <div>
            <h2 class="text-base font-semibold text-slate-900">Mi sorteo</h2>
            <p class="mt-1 text-sm text-slate-600">
              Tu ruleta es individual: solo tú ves tu resultado y puedes retomarla si pierdes la
              conexión.
            </p>
          </div>
        </div>
        <button
          type="button"
          class="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50 active:scale-[0.97]"
          data-testid="refresh-my-events"
          @click="refreshEvents"
        >
          <Check v-if="justRefreshed && !loadingEvents" class="size-4 text-emerald-600" aria-hidden="true" />
          <RefreshCw v-else class="size-4" :class="{ 'animate-spin': loadingEvents }" aria-hidden="true" />
          {{ justRefreshed && !loadingEvents ? 'Actualizado' : 'Actualizar' }}
        </button>
      </div>

      <AppAlert
        v-if="eventsError"
        class="mt-4"
        variant="error"
        title="No se pudieron cargar tus eventos"
      >
        <p>{{ eventsError }}</p>
        <AppButton
          class="mt-3"
          variant="secondary"
          size="sm"
          :loading="loadingEvents"
          @click="refreshEvents"
        >
          Reintentar
        </AppButton>
      </AppAlert>

      <ul v-if="myEvents.length" class="mt-4 space-y-3" data-testid="my-events">
        <li v-for="event in myEvents" :key="event.id">
          <NuxtLink
            :to="`/event/${event.id}`"
            class="group relative flex items-center justify-between gap-3 overflow-hidden rounded-2xl border border-amber-300/40 bg-gradient-to-br from-[#06281f] via-[#0b4a36] to-[#0e5c3f] px-4 py-4 shadow-md shadow-emerald-950/25 transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-300/70 hover:shadow-lg hover:shadow-emerald-950/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <span aria-hidden="true" class="candy-stripe absolute inset-x-0 top-0 h-1.5 opacity-90" />
            <Snowflake
              aria-hidden="true"
              class="spin-slow pointer-events-none absolute -right-3 -top-3 size-20 text-white/[0.07]"
            />
            <TreePine
              aria-hidden="true"
              class="pointer-events-none absolute -bottom-2 right-10 size-16 text-emerald-200/[0.07]"
            />
            <span class="relative z-10 min-w-0">
              <span class="flex items-center gap-2">
                <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-amber-300 ring-1 ring-white/15">
                  <Gift class="size-4" aria-hidden="true" />
                </span>
                <span class="block truncate text-base font-bold tracking-tight text-white">{{ event.name }}</span>
              </span>
              <span class="mt-1.5 block text-xs font-medium text-emerald-100/70">{{ event.year }}</span>
              <span class="mt-2.5 flex flex-wrap gap-1.5">
                <StatusBadge kind="event" :value="event.status" />
                <StatusBadge kind="phase" :value="event.phase" />
              </span>
              <span class="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-emerald-100/65">
                <span :class="eventStepIndex(event) >= 1 ? 'font-semibold text-emerald-100' : ''">
                  1. Inscrito
                </span>
                <span aria-hidden="true" class="text-amber-300/70">?</span>
                <span :class="eventStepIndex(event) >= 2 ? 'font-semibold text-emerald-100' : ''">
                  2. Sorteo listo
                </span>
                <span aria-hidden="true" class="text-amber-300/70">?</span>
                <span :class="eventStepIndex(event) >= 3 ? 'font-semibold text-amber-300' : ''">
                  3. ?Revelado!
                </span>
              </span>
            </span>
            <span class="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-400/15 text-amber-300 ring-1 ring-amber-300/30 transition group-hover:bg-amber-400/25">
              <ArrowRight class="size-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </NuxtLink>
        </li>
      </ul>

      <LoadingSpinner
        v-else-if="loadingEvents && !eventsError"
        class="mt-4"
        label="Cargando tus eventos…"
      />

      <EmptyState
        v-else-if="!eventsError"
        class="mt-4"
        title="Aún no hay evento activo"
        description="Cuando un administrador te inscriba en un evento, tu ruleta navideña aparecerá aquí."
      />
    </section>
  </div>
</template>
