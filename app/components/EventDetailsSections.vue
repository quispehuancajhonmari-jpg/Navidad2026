<script setup lang="ts">
import { CalendarClock, Gift, MapPin, Shirt, Users } from '@lucide/vue'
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
    <div v-if="title || hasAny" class="flex items-center justify-between gap-3">
      <div>
        <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-700">Para el evento</p>
        <h2 class="mt-1 text-lg font-semibold text-slate-900">{{ heading }}</h2>
      </div>
    </div>

    <p
      v-if="!hasAny"
      class="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-500"
    >
      {{ emptyMessage || 'Todavía no hay información adicional para este evento.' }}
    </p>

    <div v-else class="grid gap-4">
      <article
        v-if="details.description?.trim()"
        class="rounded-2xl border border-emerald-900/10 bg-white/95 p-5 shadow-sm"
      >
        <div class="mb-3 flex items-center gap-2">
          <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/15">
            <Gift class="size-4" aria-hidden="true" />
          </span>
          <h3 class="text-sm font-semibold text-slate-900">Sobre el evento</h3>
        </div>
        <p class="whitespace-pre-line text-sm leading-6 text-slate-700">{{ details.description }}</p>
      </article>

      <article
        v-if="hasLocation"
        class="rounded-2xl border border-emerald-900/10 bg-white/95 p-5 shadow-sm"
      >
        <div class="mb-4 flex items-center gap-2">
          <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-red-700 ring-1 ring-red-600/15">
            <MapPin class="size-4" aria-hidden="true" />
          </span>
          <h3 class="text-sm font-semibold text-slate-900">Ubicación</h3>
        </div>

        <div class="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
          <div class="space-y-2 text-sm text-slate-700">
            <p v-if="details.location.name" class="font-semibold text-slate-900">
              {{ details.location.name }}
            </p>
            <p v-if="details.location.address">{{ details.location.address }}</p>
            <p
              v-if="details.location.description"
              class="whitespace-pre-line text-slate-600"
            >
              {{ details.location.description }}
            </p>
            <a
              v-if="mapsUrl"
              :href="mapsUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-100"
            >
              <MapPin class="size-4" aria-hidden="true" />
              Abrir en Google Maps
            </a>
          </div>

          <EventQrCode v-if="mapsUrl" :url="mapsUrl" label="QR de la ubicación" />
        </div>
      </article>

      <article
        v-if="details.schedule.length > 0"
        class="rounded-2xl border border-emerald-900/10 bg-white/95 p-5 shadow-sm"
      >
        <div class="mb-4 flex items-center gap-2">
          <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-600/15">
            <CalendarClock class="size-4" aria-hidden="true" />
          </span>
          <h3 class="text-sm font-semibold text-slate-900">Cronograma</h3>
        </div>

        <ul class="space-y-3">
          <li
            v-for="(item, index) in details.schedule"
            :key="`${item.time}-${item.title}-${index}`"
            class="flex gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3"
          >
            <span class="inline-flex h-8 min-w-16 items-center justify-center rounded-lg bg-white px-2 font-mono text-sm font-semibold text-slate-900 ring-1 ring-slate-200">
              {{ item.time }}
            </span>
            <div class="min-w-0">
              <p class="font-medium text-slate-900">{{ item.title }}</p>
              <p v-if="item.description" class="mt-0.5 text-sm text-slate-600">{{ item.description }}</p>
            </div>
          </li>
        </ul>
      </article>

      <article
        v-if="hasChildren"
        class="rounded-2xl border border-emerald-900/10 bg-white/95 p-5 shadow-sm"
      >
        <div class="mb-4 flex items-center gap-2">
          <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/15">
            <Users class="size-4" aria-hidden="true" />
          </span>
          <h3 class="text-sm font-semibold text-slate-900">Niñas y niños</h3>
        </div>

        <div class="grid gap-4 md:grid-cols-2">
          <div class="rounded-xl border border-pink-200/70 bg-pink-50/40 p-4">
            <p class="mb-3 text-xs font-semibold uppercase tracking-wider text-pink-700">Niñas</p>
            <ul v-if="details.children.girls.length" class="space-y-2">
              <li
                v-for="(child, index) in details.children.girls"
                :key="`girl-${child.name}-${index}`"
                class="flex items-center justify-between gap-3 rounded-lg bg-white/90 px-3 py-2 text-sm ring-1 ring-pink-100"
              >
                <span class="font-medium text-slate-900">{{ child.name }}</span>
                <span class="text-xs text-slate-500">{{ child.age === null ? 'Edad no indicada' : `${child.age} años` }}</span>
              </li>
            </ul>
            <p v-else class="text-sm text-slate-500">Sin niñas registradas.</p>
          </div>

          <div class="rounded-xl border border-sky-200/70 bg-sky-50/40 p-4">
            <p class="mb-3 text-xs font-semibold uppercase tracking-wider text-sky-700">Niños</p>
            <ul v-if="details.children.boys.length" class="space-y-2">
              <li
                v-for="(child, index) in details.children.boys"
                :key="`boy-${child.name}-${index}`"
                class="flex items-center justify-between gap-3 rounded-lg bg-white/90 px-3 py-2 text-sm ring-1 ring-sky-100"
              >
                <span class="font-medium text-slate-900">{{ child.name }}</span>
                <span class="text-xs text-slate-500">{{ child.age === null ? 'Edad no indicada' : `${child.age} años` }}</span>
              </li>
            </ul>
            <p v-else class="text-sm text-slate-500">Sin niños registrados.</p>
          </div>
        </div>
      </article>

      <article
        v-if="details.footballTeams.length > 0"
        class="rounded-2xl border border-emerald-900/10 bg-white/95 p-5 shadow-sm"
      >
        <div class="mb-4 flex items-center gap-2">
          <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700 ring-1 ring-slate-200">
            <Shirt class="size-4" aria-hidden="true" />
          </span>
          <h3 class="text-sm font-semibold text-slate-900">Equipos de fútbol</h3>
        </div>

        <div class="grid gap-4 md:grid-cols-2">
          <div
            v-for="(team, index) in details.footballTeams"
            :key="`${team.name}-${index}`"
            class="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4"
          >
            <p class="font-semibold text-slate-900">{{ team.name }}</p>
            <ul v-if="team.players.length" class="mt-3 space-y-1.5">
              <li
                v-for="(player, playerIndex) in team.players"
                :key="`${team.name}-${player}-${playerIndex}`"
                class="flex items-center gap-2 text-sm text-slate-700"
              >
                <span class="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                <span>{{ player }}</span>
              </li>
            </ul>
            <p v-else class="mt-2 text-sm text-slate-500">Sin jugadores.</p>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>
