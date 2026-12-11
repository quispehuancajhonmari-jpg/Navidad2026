<script setup lang="ts">
definePageMeta({ middleware: ["admin"] });

import { computed } from "vue";
import {
  ArrowRight,
  Calendar,
  Gift,
  History,
  List,
  ShieldCheck,
  Snowflake,
  Sparkles,
  TreePine,
  Users,
} from "@lucide/vue";
import { useAdmin } from "../../composables/useAdmin";
import type { DashboardSummary } from "../../../shared/types/admin";

useHead({ title: "Panel de administración" });

const { dashboard } = useAdmin();
const data = await useAsyncData("admin-dashboard", dashboard);

const EMPTY_SUMMARY: DashboardSummary = {
  families: 0,
  participants: 0,
  admins: 0,
  events: 0,
  eventsByStatus: {},
  latestEvent: null,
  recentAudit: [],
  auditAvailable: false,
};

const summary = computed<DashboardSummary>(
  () => (data.data.value as DashboardSummary) ?? EMPTY_SUMMARY,
);
const loading = computed(() => data.pending.value);
const error = computed(() => data.error.value);

const kpiCards = computed(() => [
  {
    label: "Familias",
    value: summary.value.families,
    icon: Users,
    accentBar: "from-emerald-600 to-emerald-400",
    iconBox: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
  },
  {
    label: "Participantes",
    value: summary.value.participants,
    icon: List,
    accentBar: "from-red-700 to-red-500",
    iconBox: "bg-red-50 text-red-700 ring-red-600/15",
  },
  {
    label: "Administradores",
    value: summary.value.admins,
    icon: ShieldCheck,
    accentBar: "from-amber-500 to-amber-300",
    iconBox: "bg-amber-50 text-amber-700 ring-amber-600/20",
  },
  {
    label: "Eventos",
    value: summary.value.events,
    icon: Calendar,
    accentBar: "from-emerald-700 via-teal-600 to-amber-400",
    iconBox: "bg-teal-50 text-teal-700 ring-teal-600/15",
  },
]);
</script>

<template>
  <div class="space-y-6">
    <!-- Banner de cabecera festivo -->
    <header
      class="stagger-1 relative overflow-hidden rounded-3xl border border-amber-200/40 bg-gradient-to-br from-[#071f1b] via-[#0e3029] to-[#280d14] p-6 text-white shadow-lg shadow-emerald-950/15 sm:p-8"
    >
      <Snowflake
        aria-hidden="true"
        class="spin-slow pointer-events-none absolute -right-6 -top-6 size-32 text-white/[0.06]"
      />
      <TreePine
        aria-hidden="true"
        class="pointer-events-none absolute -bottom-4 right-14 size-24 text-emerald-300/[0.07]"
      />

      <div
        class="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <span
            class="inline-flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-200"
          >
            <Sparkles class="size-3.5 text-amber-300" aria-hidden="true" />
            Taller de Santa · Administración
          </span>

          <h1
            class="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl"
          >
            Panel de <span class="text-amber-300">administración</span>
          </h1>
          <p
            class="mt-1.5 max-w-2xl text-sm leading-relaxed text-emerald-100/80"
          >
            Resumen del sistema navideño y acceso rápido a los módulos
            administrativos.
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

    <AppAlert v-if="error" variant="error" title="No se pudo cargar el panel">
      {{ error.message }}
    </AppAlert>

    <!-- Métricas principales (KPIs) -->
    <section
      v-if="!loading && summary"
      class="stagger-2 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      aria-label="Resumen numérico"
    >
      <article
        v-for="card in kpiCards"
        :key="card.label"
        class="group relative overflow-hidden rounded-2xl border border-emerald-900/10 bg-white/95 p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
      >
        <div
          aria-hidden="true"
          class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r"
          :class="card.accentBar"
        />

        <div class="flex items-center justify-between gap-3">
          <div>
            <p
              class="text-xs font-semibold uppercase tracking-wider text-slate-500"
            >
              {{ card.label }}
            </p>
            <p
              class="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
            >
              {{ card.value }}
            </p>
          </div>

          <span
            class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ring-1 transition-transform duration-200 group-hover:scale-105"
            :class="card.iconBox"
          >
            <component :is="card.icon" class="size-5" aria-hidden="true" />
          </span>
        </div>
      </article>
    </section>

    <!-- Módulos de detalle -->
    <section class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <!-- Estado de los eventos -->
      <article
        class="stagger-3 relative col-span-full overflow-hidden rounded-2xl border border-amber-300/45 bg-white/95 p-5 shadow-sm sm:col-span-2 sm:p-6"
      >
        <div
          aria-hidden="true"
          class="candy-stripe absolute inset-x-0 top-0 h-1.5"
        />

        <div class="mb-4 flex items-center justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <span
              class="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/15"
            >
              <Calendar class="size-4" aria-hidden="true" />
            </span>
            <h2 class="text-sm font-semibold text-slate-900">
              Estado de los eventos
            </h2>
          </div>

          <NuxtLink
            to="/admin/events"
            class="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-50 hover:text-emerald-950"
          >
            Ver eventos
            <ArrowRight class="size-3.5" aria-hidden="true" />
          </NuxtLink>
        </div>

        <div
          v-if="Object.keys(summary.eventsByStatus).length === 0"
          class="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center text-sm text-slate-500"
        >
          Aún no hay eventos registrados por estado.
        </div>

        <div v-else class="grid gap-3 sm:grid-cols-4">
          <div
            v-for="(count, status) in summary.eventsByStatus"
            :key="status"
            class="rounded-xl border border-emerald-900/10 bg-gradient-to-b from-slate-50/90 to-emerald-50/30 p-3.5 transition-colors hover:border-emerald-600/30"
          >
            <p
              class="text-[11px] font-semibold uppercase tracking-wider text-slate-500"
            >
              {{ status }}
            </p>
            <p class="mt-1 text-2xl font-bold text-slate-900">{{ count }}</p>
          </div>
        </div>
      </article>

      <!-- Último evento -->
      <article
        v-if="summary.latestEvent"
        class="stagger-3 relative overflow-hidden rounded-2xl border border-red-900/10 bg-white/95 p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-6"
      >
        <div
          aria-hidden="true"
          class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-red-700 via-red-500 to-amber-400"
        />

        <div class="mb-4 flex items-center justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <span
              class="flex h-8 w-8 items-center justify-center rounded-xl bg-red-50 text-red-700 ring-1 ring-red-600/15"
            >
              <Gift class="size-4" aria-hidden="true" />
            </span>
            <h2 class="text-sm font-semibold text-slate-900">Último evento</h2>
          </div>

          <NuxtLink
            :to="`/admin/events/${summary.latestEvent.id}`"
            class="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 hover:text-red-900"
          >
            Abrir
            <ArrowRight class="size-3.5" aria-hidden="true" />
          </NuxtLink>
        </div>

        <dl class="space-y-2.5 text-sm">
          <div
            class="flex items-center justify-between gap-4 border-b border-slate-100 pb-2"
          >
            <dt class="text-slate-500">Nombre</dt>
            <dd class="font-semibold text-slate-900">
              {{ summary.latestEvent.name }}
            </dd>
          </div>
          <div
            class="flex items-center justify-between gap-4 border-b border-slate-100 pb-2"
          >
            <dt class="text-slate-500">Año</dt>
            <dd class="font-medium text-slate-900">
              {{ summary.latestEvent.year }}
            </dd>
          </div>
          <div
            class="flex items-center justify-between gap-4 border-b border-slate-100 pb-2"
          >
            <dt class="text-slate-500">Estado</dt>
            <dd>
              <span
                class="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-emerald-800 ring-1 ring-emerald-600/20"
              >
                {{ summary.latestEvent.status }}
              </span>
            </dd>
          </div>
          <div class="flex items-center justify-between gap-4">
            <dt class="text-slate-500">Inscritos</dt>
            <dd
              class="rounded-md bg-amber-50 px-2 py-0.5 font-mono text-xs font-semibold text-amber-900 ring-1 ring-amber-500/25"
            >
              {{ summary.latestEvent.memberCount }}
            </dd>
          </div>
        </dl>
      </article>

      <!-- Auditoría reciente -->
      <article
        class="stagger-4 relative col-span-full overflow-hidden rounded-2xl border border-emerald-900/10 bg-white/95 p-5 shadow-sm sm:col-span-1 sm:p-6"
      >
        <div
          aria-hidden="true"
          class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-700 to-amber-400"
        />

        <div class="mb-4 flex items-center justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <span
              class="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-600/20"
            >
              <History class="size-4" aria-hidden="true" />
            </span>
            <h2 class="text-sm font-semibold text-slate-900">
              Auditoría reciente
            </h2>
          </div>

          <NuxtLink
            to="/admin/audit"
            class="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-50 hover:text-emerald-950"
          >
            Ver historial
            <ArrowRight class="size-3.5" aria-hidden="true" />
          </NuxtLink>
        </div>

        <div
          v-if="!summary.auditAvailable"
          class="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-3.5 text-sm text-slate-500"
        >
          La tabla de auditoría aún no está disponible en la base de datos.
        </div>

        <ul
          v-else-if="summary.recentAudit.length === 0"
          class="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-3.5 text-sm text-slate-500"
        >
          <li>Sin acciones administrativas registradas.</li>
        </ul>

        <ul v-else class="space-y-2.5 text-sm">
          <li
            v-for="entry in summary.recentAudit"
            :key="entry.createdAt"
            class="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5 last:border-0 last:pb-0"
          >
            <span
              class="rounded-md bg-emerald-50 px-2 py-0.5 font-mono text-xs font-medium text-emerald-800 ring-1 ring-emerald-600/15"
            >
              {{ entry.action }}
            </span>
            <span class="shrink-0 text-xs text-slate-500">
              {{ new Date(entry.createdAt).toLocaleString() }}
            </span>
          </li>
        </ul>
      </article>
    </section>
  </div>
</template>
