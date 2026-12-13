<script setup lang="ts">
import {
  Gift,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Snowflake,
  Sparkles,
  TreePine,
  UserRound,
} from "@lucide/vue";
import type { ParticipantEventSummary } from "../../shared/types/presentation";

useHead({ title: "Inicio" });

const user = useAuthUser();
const isAdmin = computed(() => user.value?.accountType === "admin");

// Eventos del participante: el servidor los resuelve a partir de la sesión.
const requestFetch = useRequestFetch();
const eventsData = await useAsyncData("participant-events", async () => {
  if (isAdmin.value) return { events: [] as ParticipantEventSummary[] };
  return await requestFetch<{ events: ParticipantEventSummary[] }>(
    "/api/participant/events",
  );
});
const myEvents = computed(() => eventsData.data.value?.events ?? []);

const phaseLabels: Record<string, string> = {
  waiting: "Sin sorteo",
  pending: "Preparando la revelación",
  ready: "Ruleta lista",
  spinning: "Girando",
  revealed: "Resultado disponible",
};

function refreshEvents() {
  void eventsData.refresh();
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

      <div
        class="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <span
            class="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/30 bg-emerald-400/15 px-3 py-1 text-xs font-semibold text-emerald-200"
          >
            <Sparkles class="size-3.5 text-amber-300" aria-hidden="true" />
            Sesión verificada
          </span>

          <h1
            class="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl"
          >
            ¡Hola,
            <span class="text-amber-300">{{
              user?.displayName || user?.username
            }}</span
            >!
          </h1>
          <p
            class="mt-1.5 max-w-2xl text-sm leading-relaxed text-emerald-100/80"
          >
            Consulta tus datos de sesión, entra a tu ruleta individual y
            descubre tu resultado cuando el administrador inicie la
            presentación.
          </p>
        </div>

        <div
          aria-hidden="true"
          class="float-gift hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-red-600 to-red-800 text-amber-200 shadow-lg shadow-red-950/40 ring-2 ring-amber-300/35 sm:flex"
        >
          <Gift class="size-7" />
        </div>
      </div>
    </header>

    <!-- Tarjetas de Identidad y Sesión -->
    <section class="grid gap-4 sm:grid-cols-2">
      <!-- Tarjeta Identidad -->
      <article
        class="stagger-2 group relative overflow-hidden rounded-2xl border border-emerald-900/10 bg-white/95 p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
      >
        <div
          aria-hidden="true"
          class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-600 to-emerald-400"
        />

        <div
          class="flex items-center gap-2.5 text-sm font-semibold text-slate-900"
        >
          <span
            class="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/15"
          >
            <component
              :is="isAdmin ? ShieldCheck : UserRound"
              class="size-4"
              aria-hidden="true"
            />
          </span>
          <span>Identidad</span>
        </div>

        <dl class="mt-4 space-y-2.5 text-sm">
          <div
            class="flex items-center justify-between gap-4 border-b border-slate-100 pb-2"
          >
            <dt class="text-slate-500">Usuario</dt>
            <dd class="font-medium text-slate-900">{{ user?.username }}</dd>
          </div>
          <div
            class="flex items-center justify-between gap-4 border-b border-slate-100 pb-2"
          >
            <dt class="text-slate-500">Nombre</dt>
            <dd class="font-medium text-slate-900">
              {{ user?.displayName || "—" }}
            </dd>
          </div>
          <div
            class="flex items-center justify-between gap-4 border-b border-slate-100 pb-2"
          >
            <dt class="text-slate-500">Rol</dt>
            <dd>
              <span
                class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold"
                :class="
                  isAdmin
                    ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-600/20'
                    : 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600/20'
                "
              >
                {{ isAdmin ? "Administrador" : "Participante" }}
              </span>
            </dd>
          </div>
          <div class="flex items-center justify-between gap-4">
            <dt class="text-slate-500">Estado</dt>
            <dd
              class="inline-flex items-center gap-1.5 font-medium text-slate-900"
            >
              <span
                class="h-2 w-2 rounded-full bg-emerald-500"
                aria-hidden="true"
              />
              {{ user?.status }}
            </dd>
          </div>
        </dl>
      </article>

      <!-- Tarjeta Familia y sesión -->
      <article
        class="stagger-3 group relative overflow-hidden rounded-2xl border border-red-900/10 bg-white/95 p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
      >
        <div
          aria-hidden="true"
          class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-red-700 via-red-500 to-amber-400"
        />

        <div
          class="flex items-center gap-2.5 text-sm font-semibold text-slate-900"
        >
          <span
            class="flex h-8 w-8 items-center justify-center rounded-xl bg-red-50 text-red-700 ring-1 ring-red-600/15"
          >
            <KeyRound class="size-4" aria-hidden="true" />
          </span>
          <span>Familia y sesión</span>
        </div>

        <dl class="mt-4 space-y-3 text-sm">
          <div
            class="flex items-center justify-between gap-4 border-b border-slate-100 pb-2.5"
          >
            <dt class="text-slate-500">Familia</dt>
            <dd
              class="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-800"
            >
              {{ user?.familyId || "Sin familia (administrador)" }}
            </dd>
          </div>
          <div>
            <dt class="text-slate-500">ID de sesión</dt>
            <dd
              class="mt-1.5 break-all rounded-lg border border-slate-200/80 bg-slate-50/80 px-2.5 py-1.5 font-mono text-xs text-slate-700"
            >
              {{ user?.id }}
            </dd>
          </div>
        </dl>
      </article>
    </section>

    <!-- Alerta de Administrador -->
    <AppAlert
      v-if="isAdmin"
      class="stagger-4"
      variant="info"
      title="Sesión administrativa"
    >
      Desde el panel de administración puedes gestionar familias,
      participantes, eventos y sorteos.
    </AppAlert>

    <!-- Sección Mi sorteo (Participantes) -->
    <section
      v-else
      class="stagger-4 relative overflow-hidden rounded-2xl border border-amber-300/50 bg-white/95 p-5 shadow-sm sm:p-6"
    >
      <!-- Borde superior tipo bastón de caramelo -->
      <div
        aria-hidden="true"
        class="candy-stripe absolute inset-x-0 top-0 h-1.5"
      />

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
              Tu ruleta es individual: solo tú ves tu resultado, y puedes
              retomarla si pierdes la conexión.
            </p>
          </div>
        </div>
        <button
          type="button"
          class="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
          data-testid="refresh-my-events"
          @click="refreshEvents"
        >
          <RefreshCw class="size-4" aria-hidden="true" />
          Actualizar
        </button>
      </div>

      <ul v-if="myEvents.length" class="mt-4 space-y-3" data-testid="my-events">
        <li v-for="event in myEvents" :key="event.id">
          <NuxtLink
            :to="`/event/${event.id}`"
            class="flex items-center justify-between gap-3 rounded-xl border border-emerald-900/10 bg-gradient-to-br from-emerald-50/70 to-amber-50/40 px-4 py-3 transition hover:border-emerald-300 hover:shadow-sm"
          >
            <span>
              <span class="block text-sm font-semibold text-slate-900">
                {{ event.name }}
              </span>
              <span class="mt-0.5 block text-xs text-slate-500">
                {{ phaseLabels[event.phase] || event.phase }}
              </span>
            </span>
            <span
              class="inline-flex shrink-0 items-center rounded-full bg-white px-2.5 py-1 text-xs font-semibold capitalize text-emerald-800 ring-1 ring-emerald-600/15"
            >
              {{ event.status }}
            </span>
          </NuxtLink>
        </li>
      </ul>

      <EmptyState
        v-else
        class="mt-4"
        title="Aún no hay evento activo"
        description="Cuando un administrador te inscriba en un evento, tu ruleta navideña aparecerá aquí."
      />
    </section>
  </div>
</template>
