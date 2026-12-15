<script setup lang="ts">
import {
  CalendarClock,
  Gift,
  MapPin,
  Shirt,
  Snowflake,
  Sparkles,
  Star,
  TreePine,
  Users,
} from '@lucide/vue'
import type { EventDetails } from '../../shared/types/event-details'
import { resolveEventMapsUrl } from '../../shared/utils/maps'

const props = defineProps<{
  details: EventDetails
  title?: string
  emptyMessage?: string
}>()

const mapsUrl = computed(() =>
  resolveEventMapsUrl({
    mapsUrl: props.details.location.mapsUrl,
    address: props.details.location.address,
  }),
)

const hasLocation = computed(() => {
  const location = props.details.location
  return Boolean(
    location.name?.trim() ||
      location.address?.trim() ||
      location.description?.trim() ||
      mapsUrl.value,
  )
})

const hasChildren = computed(
  () => props.details.children.girls.length > 0 || props.details.children.boys.length > 0,
)

const hasAny = computed(
  () =>
    Boolean(props.details.description?.trim()) ||
    hasLocation.value ||
    props.details.schedule.length > 0 ||
    hasChildren.value ||
    props.details.footballTeams.length > 0,
)

const heading = computed(() => props.title ?? 'Información del evento')
</script>

<template>
  <section class="space-y-4">
    <div
      v-if="title || hasAny"
      class="relative overflow-hidden rounded-2xl border border-amber-300/40 bg-gradient-to-br from-[#06281f] via-[#0b4a36] to-[#0e5c3f] px-5 py-4 shadow-md shadow-emerald-950/15"
    >
      <span aria-hidden="true" class="candy-stripe absolute inset-x-0 top-0 h-1.5 opacity-90" />
      <Snowflake
        aria-hidden="true"
        class="spin-slow pointer-events-none absolute -right-4 -top-4 size-20 text-white/[0.06]"
      />
      <TreePine
        aria-hidden="true"
        class="pointer-events-none absolute -bottom-2 right-16 size-16 text-emerald-200/[0.07]"
      />
      <div class="relative z-10 flex items-center gap-3">
        <span
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300 ring-1 ring-amber-300/30"
        >
          <Sparkles class="size-5" aria-hidden="true" />
        </span>
        <div>
          <p class="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-300/90">
            Para el evento
          </p>
          <h2 class="mt-0.5 text-lg font-bold tracking-tight text-white sm:text-xl">
            {{ heading }}
          </h2>
        </div>
      </div>
    </div>

    <p
      v-if="!hasAny"
      class="rounded-xl border border-dashed border-emerald-200 bg-emerald-50/40 px-4 py-4 text-sm text-slate-600"
    >
      {{ emptyMessage || 'Todavía no hay información adicional para este evento.' }}
    </p>

    <div v-else class="grid gap-4">
      <article
        v-if="details.description?.trim()"
        class="overflow-hidden rounded-2xl border border-amber-300/40 bg-[#fffdf8] shadow-sm"
      >
        <div class="relative overflow-hidden bg-gradient-to-r from-[#0b3d2e] via-[#14533d] to-[#1a5c45] px-5 py-3.5">
          <span aria-hidden="true" class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-amber-300/20">
            <Sparkles class="size-10" />
          </span>
          <div class="relative flex items-center gap-3">
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300 ring-1 ring-amber-300/30">
              <Gift class="size-4" aria-hidden="true" />
            </span>
            <h3 class="text-sm font-semibold tracking-wide text-white">Sobre el evento</h3>
          </div>
        </div>
        <div class="px-5 py-4">
          <p class="whitespace-pre-line text-[15px] leading-7 text-emerald-950/85">
            {{ details.description }}
          </p>
        </div>
      </article>

      <article
        v-if="hasLocation"
        class="overflow-hidden rounded-2xl border border-amber-300/40 bg-[#fffdf8] shadow-sm"
      >
        <div class="relative overflow-hidden bg-gradient-to-r from-[#5c141b] via-[#7a1c24] to-[#8b2a1f] px-5 py-3.5">
          <span aria-hidden="true" class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-amber-200/20">
            <Star class="size-10" />
          </span>
          <div class="relative flex items-center gap-3">
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-300/20 text-amber-200 ring-1 ring-amber-200/30">
              <MapPin class="size-4" aria-hidden="true" />
            </span>
            <h3 class="text-sm font-semibold tracking-wide text-white">Ubicación</h3>
          </div>
        </div>

        <div class="grid gap-5 p-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
          <div class="space-y-3">
            <p v-if="details.location.name" class="flex items-start gap-2 text-base font-bold text-emerald-950">
              <span aria-hidden="true" class="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-red-500"></span>
              <span>{{ details.location.name }}</span>
            </p>
            <p v-if="details.location.address" class="flex items-start gap-2 text-sm leading-6 text-slate-700">
              <MapPin class="mt-0.5 size-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{{ details.location.address }}</span>
            </p>
            <p
              v-if="details.location.description"
              class="whitespace-pre-line rounded-xl bg-amber-50/70 px-4 py-3 text-sm leading-6 text-slate-700 ring-1 ring-amber-200/60"
            >
              {{ details.location.description }}
            </p>
            <a
              v-if="mapsUrl"
              :href="mapsUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-700 to-emerald-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-emerald-800 hover:to-emerald-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <MapPin class="size-4" aria-hidden="true" />
              Abrir en Google Maps
            </a>
          </div>

          <div class="flex justify-center md:justify-end">
            <EventQrCode v-if="mapsUrl" :url="mapsUrl" label="QR de la ubicación" />
          </div>
        </div>
      </article>

      <article
        v-if="details.schedule.length > 0"
        class="overflow-hidden rounded-2xl border border-amber-300/40 bg-[#fffdf8] shadow-sm"
      >
        <div class="relative overflow-hidden bg-gradient-to-r from-[#7a4a00] via-[#925a06] to-[#a16207] px-5 py-3.5">
          <span aria-hidden="true" class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-amber-100/20">
            <CalendarClock class="size-10" />
          </span>
          <div class="relative flex items-center gap-3">
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-amber-100 ring-1 ring-white/20">
              <CalendarClock class="size-4" aria-hidden="true" />
            </span>
            <h3 class="text-sm font-semibold tracking-wide text-white">Cronograma</h3>
          </div>
        </div>

        <ul class="space-y-0 p-4 sm:p-5">
          <li
            v-for="(item, index) in details.schedule"
            :key="`${item.time}-${item.title}-${index}`"
            class="relative flex gap-4 pb-4 last:pb-0"
          >
            <span
              v-if="index < details.schedule.length - 1"
              aria-hidden="true"
              class="absolute left-[2.35rem] top-10 h-[calc(100%-1.25rem)] w-px bg-gradient-to-b from-amber-300 to-emerald-200"
            />
            <span
              class="relative z-10 inline-flex h-10 min-w-[4.75rem] shrink-0 items-center justify-center rounded-xl border border-amber-200 bg-gradient-to-b from-amber-50 to-white px-2 font-mono text-sm font-bold text-emerald-900 shadow-sm"
            >
              {{ item.time }}
            </span>
            <div class="min-w-0 pt-0.5">
              <p class="flex items-center gap-2 font-semibold text-emerald-950">
                <span
                  aria-hidden="true"
                  class="h-2 w-2 shrink-0 rounded-full"
                  :class="index % 3 === 0 ? 'bg-red-500' : index % 3 === 1 ? 'bg-emerald-500' : 'bg-amber-400'"
                ></span>
                <span>{{ item.title }}</span>
              </p>
              <p v-if="item.description" class="mt-1 pl-4 text-sm leading-6 text-slate-600">
                {{ item.description }}
              </p>
            </div>
          </li>
        </ul>
      </article>

      <article
        v-if="hasChildren"
        class="overflow-hidden rounded-2xl border border-amber-300/40 bg-[#fffdf8] shadow-sm"
      >
        <div class="relative overflow-hidden bg-gradient-to-r from-[#0b4a36] via-[#13604a] to-[#7a1f3a] px-5 py-3.5">
          <span aria-hidden="true" class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-pink-200/20">
            <Users class="size-10" />
          </span>
          <div class="relative flex items-center gap-3">
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-amber-100 ring-1 ring-white/20">
              <Users class="size-4" aria-hidden="true" />
            </span>
            <div>
              <h3 class="text-sm font-semibold tracking-wide text-white">Niñas y niños</h3>
              <p class="text-[11px] text-emerald-100/75">Solo informativo, no participan en el sorteo</p>
            </div>
          </div>
        </div>

        <div class="grid gap-4 p-5 md:grid-cols-2">
          <div class="rounded-xl border border-pink-200/80 bg-gradient-to-b from-pink-50/80 to-white p-4">
            <p class="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-pink-700">
              <span aria-hidden="true" class="text-sm">🎀</span>
              Niñas
            </p>
            <ul v-if="details.children.girls.length" class="space-y-2">
              <li
                v-for="(child, index) in details.children.girls"
                :key="`girl-${child.name}-${index}`"
                class="flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2.5 text-sm shadow-sm ring-1 ring-pink-100"
              >
                <span class="flex items-center gap-2 font-semibold text-slate-800">
                  <span aria-hidden="true" class="h-2 w-2 rounded-full bg-pink-400"></span>
                  {{ child.name }}
                </span>
                <span class="shrink-0 rounded-full bg-pink-50 px-2 py-0.5 text-xs font-medium text-pink-700 ring-1 ring-pink-200/70">
                  {{ child.age === null ? 'Edad no indicada' : `${child.age} años` }}
                </span>
              </li>
            </ul>
            <p v-else class="text-sm text-slate-500">Sin niñas registradas.</p>
          </div>

          <div class="rounded-xl border border-sky-200/80 bg-gradient-to-b from-sky-50/80 to-white p-4">
            <p class="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-sky-700">
              <span aria-hidden="true" class="text-sm">⭐</span>
              Niños
            </p>
            <ul v-if="details.children.boys.length" class="space-y-2">
              <li
                v-for="(child, index) in details.children.boys"
                :key="`boy-${child.name}-${index}`"
                class="flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2.5 text-sm shadow-sm ring-1 ring-sky-100"
              >
                <span class="flex items-center gap-2 font-semibold text-slate-800">
                  <span aria-hidden="true" class="h-2 w-2 rounded-full bg-sky-400"></span>
                  {{ child.name }}
                </span>
                <span class="shrink-0 rounded-full bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-700 ring-1 ring-sky-200/70">
                  {{ child.age === null ? 'Edad no indicada' : `${child.age} años` }}
                </span>
              </li>
            </ul>
            <p v-else class="text-sm text-slate-500">Sin niños registrados.</p>
          </div>
        </div>
      </article>

      <article
        v-if="details.footballTeams.length > 0"
        class="overflow-hidden rounded-2xl border border-amber-300/40 bg-[#fffdf8] shadow-sm"
      >
        <div class="relative overflow-hidden bg-gradient-to-r from-[#0f3d2a] via-[#166534] to-[#14532d] px-5 py-3.5">
          <span aria-hidden="true" class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-emerald-200/15">
            <Shirt class="size-10" />
          </span>
          <div class="relative flex items-center gap-3">
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-emerald-100 ring-1 ring-white/20">
              <Shirt class="size-4" aria-hidden="true" />
            </span>
            <h3 class="text-sm font-semibold tracking-wide text-white">Equipos de fútbol</h3>
          </div>
        </div>

        <div class="grid gap-4 p-5 md:grid-cols-2">
          <div
            v-for="(team, index) in details.footballTeams"
            :key="`${team.name}-${index}`"
            class="overflow-hidden rounded-xl border border-emerald-200/80 bg-white shadow-sm"
          >
            <div class="flex items-center justify-between gap-2 border-b border-emerald-100 bg-gradient-to-r from-emerald-50 to-amber-50/50 px-4 py-3">
              <p class="flex items-center gap-2 font-bold text-emerald-950">
                <span
                  aria-hidden="true"
                  class="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-700 text-[10px] font-bold text-white"
                  >{{ index + 1 }}</span
                >
                {{ team.name }}
              </p>
              <span class="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                {{ team.players.length }} {{ team.players.length === 1 ? 'jugador' : 'jugadores' }}
              </span>
            </div>
            <ul v-if="team.players.length" class="flex flex-wrap gap-2 p-4">
              <li
                v-for="(player, playerIndex) in team.players"
                :key="`${team.name}-${player}-${playerIndex}`"
                class="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-900 ring-1 ring-emerald-200/80"
              >
                <span aria-hidden="true" class="text-[10px] text-amber-500">★</span>
                {{ player }}
              </li>
            </ul>
            <p v-else class="px-4 py-3 text-sm text-slate-500">Sin jugadores.</p>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>