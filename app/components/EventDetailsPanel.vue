<script setup lang="ts">
import { CalendarClock, Gift, MapPin, Plus, Shirt, Trash2, Users } from '@lucide/vue'
import type { EnrollmentSummary } from '../../shared/types/admin'
import type { EventChild, EventDetails } from '../../shared/types/event-details'
import { EMPTY_EVENT_DETAILS } from '../../shared/types/event-details'
import { resolveEventMapsUrl } from '../../shared/utils/maps'
import { apiErrorMessage } from '../../shared/utils/api-error'

const props = defineProps<{
  eventId: string
  enrollments: EnrollmentSummary[]
}>()

const { getEventDetails, updateEventDetails } = useAdmin()
const toast = useToast()

type SectionKey = 'description' | 'location' | 'schedule' | 'children' | 'teams'

const detailsData = await useAsyncData(`admin-event-details-${props.eventId}`, () =>
  getEventDetails(props.eventId),
)

const details = computed(() => detailsData.data.value?.details ?? { eventId: props.eventId, ...structuredClone(EMPTY_EVENT_DETAILS) })
const loadError = computed(() => detailsData.error.value)
const loadingDetails = computed(() => detailsData.pending.value)
const refreshingDetails = ref(false)

async function refreshDetails() {
  refreshingDetails.value = true
  try {
    await detailsData.refresh()
  } finally {
    refreshingDetails.value = false
  }
}

const editing = ref<SectionKey | null>(null)
const savingSection = ref<SectionKey | null>(null)
const sectionError = ref('')

const draftDescription = ref('')
const draftLocationName = ref('')
const draftLocationAddress = ref('')
const draftLocationDescription = ref('')
const draftLocationMapsUrl = ref('')
const draftSchedule = ref<Array<{ time: string; title: string; description: string }>>([])
const draftGirls = ref<Array<{ name: string; age: string }>>([])
const draftBoys = ref<Array<{ name: string; age: string }>>([])
const draftTeams = ref<Array<{ name: string; players: string[]; picker: string; manual: string }>>([])

function resetSectionError() {
  sectionError.value = ''
}

function startEdit(section: SectionKey) {
  resetSectionError()
  const current = details.value
  if (section === 'description') {
    draftDescription.value = current.description ?? ''
  } else if (section === 'location') {
    draftLocationName.value = current.location.name ?? ''
    draftLocationAddress.value = current.location.address ?? ''
    draftLocationDescription.value = current.location.description ?? ''
    draftLocationMapsUrl.value = current.location.mapsUrl ?? ''
  } else if (section === 'schedule') {
    draftSchedule.value = current.schedule.map((item) => ({
      time: item.time,
      title: item.title,
      description: item.description ?? '',
    }))
  } else if (section === 'children') {
    draftGirls.value = current.children.girls.map(toChildDraft)
    draftBoys.value = current.children.boys.map(toChildDraft)
  } else if (section === 'teams') {
    draftTeams.value = current.footballTeams.map((team) => ({
      name: team.name,
      players: [...team.players],
      picker: '',
      manual: '',
    }))
  }
  editing.value = section
}

function cancelEdit() {
  editing.value = null
  resetSectionError()
}

function toChildDraft(child: EventChild) {
  return { name: child.name, age: child.age === null ? '' : String(child.age) }
}

function fromChildDraft(child: { name: string; age: string }): EventChild {
  const trimmedAge = child.age.trim()
  const age = trimmedAge === '' ? null : Number(trimmedAge)
  return {
    name: child.name.trim(),
    age: Number.isFinite(age as number) ? (age as number) : null,
  }
}

const participantNames = computed(() => {
  const seen = new Set<string>()
  const names: string[] = []
  for (const member of props.enrollments) {
    if (member.membershipStatus !== 'active') continue
    const name = member.displayNameSnapshot.trim()
    const key = name.toLocaleLowerCase('es')
    if (!name || seen.has(key)) continue
    seen.add(key)
    names.push(name)
  }
  return names.sort((a, b) => a.localeCompare(b, 'es'))
})

const childNames = computed(() => {
  const seen = new Set<string>()
  const names: string[] = []
  for (const child of [...draftGirls.value, ...draftBoys.value]) {
    const name = child.name.trim()
    const key = name.toLocaleLowerCase('es')
    if (!name || seen.has(key)) continue
    seen.add(key)
    names.push(name)
  }
  return names.sort((a, b) => a.localeCompare(b, 'es'))
})

const availablePlayers = computed(() => {
  return [
    ...participantNames.value.map((name) => ({ value: `p:${name}`, label: name, group: 'Participantes' })),
    ...childNames.value.map((name) => ({ value: `c:${name}`, label: name, group: 'Infantiles' })),
  ]
})

function addScheduleItem() {
  draftSchedule.value.push({ time: '', title: '', description: '' })
}

function removeScheduleItem(index: number) {
  draftSchedule.value.splice(index, 1)
}

function moveScheduleItem(index: number, direction: -1 | 1) {
  const next = index + direction
  if (next < 0 || next >= draftSchedule.value.length) return
  const [item] = draftSchedule.value.splice(index, 1)
  if (item) draftSchedule.value.splice(next, 0, item)
}

function addChild(group: 'girls' | 'boys') {
  const target = group === 'girls' ? draftGirls : draftBoys
  target.value.push({ name: '', age: '' })
}

function removeChild(group: 'girls' | 'boys', index: number) {
  const target = group === 'girls' ? draftGirls : draftBoys
  target.value.splice(index, 1)
}

function addTeam() {
  draftTeams.value.push({ name: '', players: [], picker: '', manual: '' })
}

function removeTeam(index: number) {
  draftTeams.value.splice(index, 1)
}

function normalizePlayerName(value: string) {
  return value.trim().replace(/\s+/g, ' ')
}

function addPlayerToTeam(teamIndex: number, source: 'picker' | 'manual') {
  const team = draftTeams.value[teamIndex]
  if (!team) return
  const raw = source === 'picker' ? team.picker.replace(/^[pc]:/, '') : team.manual
  const name = normalizePlayerName(raw)
  if (!name) return
  const exists = team.players.some((player) => player.toLocaleLowerCase('es') === name.toLocaleLowerCase('es'))
  if (exists) {
    sectionError.value = `"${name}" ya está en este equipo.`
    return
  }
  team.players.push(name)
  team.picker = ''
  team.manual = ''
  resetSectionError()
}

function removePlayerFromTeam(teamIndex: number, playerIndex: number) {
  draftTeams.value[teamIndex]?.players.splice(playerIndex, 1)
}

function mapsPreviewUrl() {
  return resolveEventMapsUrl({
    mapsUrl: draftLocationMapsUrl.value,
    address: draftLocationAddress.value,
  })
}

async function saveSection(section: SectionKey) {
  savingSection.value = section
  resetSectionError()
  try {
    let payload: Record<string, unknown> = {}
    if (section === 'description') {
      payload = { description: draftDescription.value }
    } else if (section === 'location') {
      payload = {
        location: {
          name: draftLocationName.value,
          address: draftLocationAddress.value,
          description: draftLocationDescription.value,
          mapsUrl: draftLocationMapsUrl.value,
        },
      }
    } else if (section === 'schedule') {
      payload = {
        schedule: draftSchedule.value.map((item) => ({
          time: item.time.trim(),
          title: item.title.trim(),
          description: item.description.trim() || null,
        })),
      }
    } else if (section === 'children') {
      payload = {
        children: {
          girls: draftGirls.value.map(fromChildDraft).filter((child) => child.name),
          boys: draftBoys.value.map(fromChildDraft).filter((child) => child.name),
        },
      }
    } else if (section === 'teams') {
      payload = {
        footballTeams: draftTeams.value
          .map((team) => ({
            name: team.name.trim(),
            players: team.players.map(normalizePlayerName).filter(Boolean),
          }))
          .filter((team) => team.name || team.players.length > 0),
      }
    }

    await updateEventDetails(props.eventId, payload)
    await detailsData.refresh()
    editing.value = null
    toast.success('Información del evento guardada.')
  } catch (error) {
    sectionError.value = apiErrorMessage(error, 'No se pudo guardar la información')
  } finally {
    savingSection.value = null
  }
}

const hasAnyDetails = computed(() => {
  const d = details.value
  return Boolean(
    d.description?.trim() ||
      d.location.name?.trim() ||
      d.location.address?.trim() ||
      d.location.description?.trim() ||
      d.location.mapsUrl?.trim() ||
      d.schedule.length ||
      d.children.girls.length ||
      d.children.boys.length ||
      d.footballTeams.length,
  )
})
</script>

<template>
  <section class="stagger-3 relative overflow-hidden rounded-2xl border border-emerald-900/10 bg-white/95 p-5 shadow-sm sm:p-6">
    <div aria-hidden="true" class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-600 via-amber-400 to-red-500" />

    <div class="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 class="text-sm font-semibold text-slate-900">Información para participantes</h2>
        <p class="mt-1 text-xs text-slate-500">
          Esta información aparece debajo de la ruleta en la página del participante. No afecta al sorteo.
        </p>
      </div>
      <AppButton variant="ghost" size="sm" :loading="refreshingDetails" @click="refreshDetails">
        Actualizar
      </AppButton>
    </div>

    <AppAlert v-if="loadError" variant="error" title="No se pudo cargar la información">
      {{ apiErrorMessage(loadError, 'Comprueba que la migración event_details esté aplicada.') }}
    </AppAlert>

    <div class="space-y-4">
      <!-- Descripción -->
      <article class="rounded-xl border border-slate-200/80 bg-slate-50/40 p-4">
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-2">
            <Gift class="size-4 text-emerald-700" aria-hidden="true" />
            <div>
              <h3 class="text-sm font-semibold text-slate-900">Descripción</h3>
              <p class="text-xs text-slate-500">Mensaje o indicaciones generales del evento.</p>
            </div>
          </div>
          <AppButton variant="ghost" size="sm" @click="editing === 'description' ? cancelEdit() : startEdit('description')">
            {{ editing === 'description' ? 'Cancelar' : (details.description ? 'Editar' : 'Agregar') }}
          </AppButton>
        </div>

        <p v-if="editing !== 'description'" class="mt-3 whitespace-pre-line text-sm text-slate-700">
          {{ details.description || 'Sin descripción.' }}
        </p>

        <form v-else class="mt-4 space-y-3" @submit.prevent="saveSection('description')">
          <AppTextarea
            v-model="draftDescription"
            label="Descripción del evento"
            name="eventDescription"
            :rows="5"
            :maxlength="4000"
            placeholder="Ej. Traer un detalle, llegar puntual, etc."
          />
          <AppAlert v-if="sectionError" variant="error">{{ sectionError }}</AppAlert>
          <AppButton type="submit" :loading="savingSection === 'description'">Guardar descripción</AppButton>
        </form>
      </article>

      <!-- Ubicación -->
      <article class="rounded-xl border border-slate-200/80 bg-slate-50/40 p-4">
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-2">
            <MapPin class="size-4 text-red-700" aria-hidden="true" />
            <div>
              <h3 class="text-sm font-semibold text-slate-900">Ubicación y QR</h3>
              <p class="text-xs text-slate-500">Dirección, enlace de Google Maps y QR visible.</p>
            </div>
          </div>
          <AppButton variant="ghost" size="sm" @click="editing === 'location' ? cancelEdit() : startEdit('location')">
            {{ editing === 'location' ? 'Cancelar' : (hasAnyDetails && (details.location.address || details.location.mapsUrl) ? 'Editar' : 'Agregar') }}
          </AppButton>
        </div>

        <div v-if="editing !== 'location'" class="mt-3 grid gap-4 md:grid-cols-[minmax(0,1fr)_auto]">
          <div class="space-y-1 text-sm text-slate-700">
            <p v-if="details.location.name" class="font-medium text-slate-900">{{ details.location.name }}</p>
            <p v-if="details.location.address">{{ details.location.address }}</p>
            <p v-if="details.location.description" class="whitespace-pre-line text-slate-600">{{ details.location.description }}</p>
            <p v-if="!details.location.name && !details.location.address && !details.location.description && !details.location.mapsUrl" class="text-slate-500">Sin ubicación.</p>
            <a
              v-if="resolveEventMapsUrl({ mapsUrl: details.location.mapsUrl, address: details.location.address })"
              :href="resolveEventMapsUrl({ mapsUrl: details.location.mapsUrl, address: details.location.address }) || undefined"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-2 pt-1 font-semibold text-emerald-700 hover:underline"
            >
              Abrir en Google Maps
            </a>
          </div>
          <EventQrCode
            v-if="resolveEventMapsUrl({ mapsUrl: details.location.mapsUrl, address: details.location.address })"
            :url="resolveEventMapsUrl({ mapsUrl: details.location.mapsUrl, address: details.location.address })!"
            label="QR de la ubicación"
          />
        </div>

        <form v-else class="mt-4 space-y-3" @submit.prevent="saveSection('location')">
          <div class="grid gap-3 sm:grid-cols-2">
            <AppField v-model="draftLocationName" label="Nombre del lugar" name="locationName" placeholder="Ej. Casa de la familia" />
            <AppField v-model="draftLocationAddress" label="Dirección" name="locationAddress" placeholder="Calle, número, ciudad" />
          </div>
          <AppTextarea
            v-model="draftLocationDescription"
            label="Descripción de la ubicación"
            name="locationDescription"
            :rows="3"
            placeholder="Referencias, indicaciones de llegada, etc."
          />
          <AppField
            v-model="draftLocationMapsUrl"
            label="Enlace de Google Maps (opcional)"
            name="locationMapsUrl"
            type="url"
            placeholder="https://maps.app.goo.gl/..."
          />
          <p class="text-xs text-slate-500">
            Si no pegas un enlace, el QR se generará con la dirección.
          </p>

          <div v-if="mapsPreviewUrl()" class="rounded-xl border border-emerald-200/70 bg-white p-3">
            <p class="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">Vista previa del QR</p>
            <EventQrCode :url="mapsPreviewUrl()!" label="QR de la ubicación" />
          </div>

          <AppAlert v-if="sectionError" variant="error">{{ sectionError }}</AppAlert>
          <AppButton type="submit" :loading="savingSection === 'location'">Guardar ubicación</AppButton>
        </form>
      </article>

      <!-- Cronograma -->
      <article class="rounded-xl border border-slate-200/80 bg-slate-50/40 p-4">
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-2">
            <CalendarClock class="size-4 text-amber-700" aria-hidden="true" />
            <div>
              <h3 class="text-sm font-semibold text-slate-900">Cronograma</h3>
              <p class="text-xs text-slate-500">Horas y actividades del evento.</p>
            </div>
          </div>
          <AppButton variant="ghost" size="sm" @click="editing === 'schedule' ? cancelEdit() : startEdit('schedule')">
            {{ editing === 'schedule' ? 'Cancelar' : (details.schedule.length ? 'Editar' : 'Agregar') }}
          </AppButton>
        </div>

        <ul v-if="editing !== 'schedule'" class="mt-3 space-y-2">
          <li
            v-for="(item, index) in details.schedule"
            :key="`${item.time}-${index}`"
            class="flex gap-3 rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-slate-200/80"
          >
            <span class="font-mono font-semibold text-slate-900">{{ item.time }}</span>
            <span class="text-slate-700">{{ item.title }}</span>
          </li>
          <li v-if="details.schedule.length === 0" class="text-sm text-slate-500">Sin cronograma.</li>
        </ul>

        <form v-else class="mt-4 space-y-3" @submit.prevent="saveSection('schedule')">
          <div
            v-for="(item, index) in draftSchedule"
            :key="index"
            class="grid gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:grid-cols-[9rem_minmax(0,1fr)_minmax(0,1fr)_auto]"
          >
            <label class="block">
              <span class="mb-1 block text-xs font-medium text-slate-700">Hora</span>
              <input v-model="item.time" type="time" class="block w-full rounded-xl border border-slate-300/90 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200/70" />
            </label>
            <label class="block">
              <span class="mb-1 block text-xs font-medium text-slate-700">Actividad</span>
              <input v-model="item.title" type="text" maxlength="120" placeholder="Llegada" class="block w-full rounded-xl border border-slate-300/90 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200/70" />
            </label>
            <label class="block">
              <span class="mb-1 block text-xs font-medium text-slate-700">Detalle (opcional)</span>
              <input v-model="item.description" type="text" maxlength="240" placeholder="Opcional" class="block w-full rounded-xl border border-slate-300/90 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200/70" />
            </label>
            <div class="flex items-end gap-1">
              <button type="button" class="rounded-lg border border-slate-200 px-2 py-2 text-xs text-slate-600 hover:bg-slate-50" aria-label="Subir" @click="moveScheduleItem(index, -1)">↑</button>
              <button type="button" class="rounded-lg border border-slate-200 px-2 py-2 text-xs text-slate-600 hover:bg-slate-50" aria-label="Bajar" @click="moveScheduleItem(index, 1)">↓</button>
              <button type="button" class="rounded-lg border border-red-200 px-2 py-2 text-xs text-red-700 hover:bg-red-50" aria-label="Quitar" @click="removeScheduleItem(index)">
                <Trash2 class="size-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <AppButton type="button" variant="secondary" size="sm" @click="addScheduleItem">
              <Plus class="size-4" aria-hidden="true" />
              Agregar actividad
            </AppButton>
            <AppButton type="submit" :loading="savingSection === 'schedule'">Guardar cronograma</AppButton>
          </div>
          <AppAlert v-if="sectionError" variant="error">{{ sectionError }}</AppAlert>
        </form>
      </article>

      <!-- Niñas y niños -->
      <article class="rounded-xl border border-slate-200/80 bg-slate-50/40 p-4">
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-2">
            <Users class="size-4 text-emerald-700" aria-hidden="true" />
            <div>
              <h3 class="text-sm font-semibold text-slate-900">Niñas y niños</h3>
              <p class="text-xs text-slate-500">Solo informativo: no participan en el sorteo.</p>
            </div>
          </div>
          <AppButton variant="ghost" size="sm" @click="editing === 'children' ? cancelEdit() : startEdit('children')">
            {{ editing === 'children' ? 'Cancelar' : ((details.children.girls.length || details.children.boys.length) ? 'Editar' : 'Agregar') }}
          </AppButton>
        </div>

        <div v-if="editing !== 'children'" class="mt-3 grid gap-3 sm:grid-cols-2 text-sm">
          <div>
            <p class="mb-2 text-xs font-semibold uppercase tracking-wider text-pink-700">Niñas</p>
            <ul class="space-y-1 text-slate-700">
              <li v-for="(child, index) in details.children.girls" :key="`g-${index}`">
                {{ child.name }}<span v-if="child.age !== null" class="text-slate-500"> · {{ child.age }} años</span>
              </li>
              <li v-if="details.children.girls.length === 0" class="text-slate-500">Sin niñas.</li>
            </ul>
          </div>
          <div>
            <p class="mb-2 text-xs font-semibold uppercase tracking-wider text-sky-700">Niños</p>
            <ul class="space-y-1 text-slate-700">
              <li v-for="(child, index) in details.children.boys" :key="`b-${index}`">
                {{ child.name }}<span v-if="child.age !== null" class="text-slate-500"> · {{ child.age }} años</span>
              </li>
              <li v-if="details.children.boys.length === 0" class="text-slate-500">Sin niños.</li>
            </ul>
          </div>
        </div>

        <form v-else class="mt-4 space-y-4" @submit.prevent="saveSection('children')">
          <div class="grid gap-4 lg:grid-cols-2">
            <div class="rounded-xl border border-pink-200/70 bg-pink-50/30 p-3">
              <p class="mb-3 text-xs font-semibold uppercase tracking-wider text-pink-700">Niñas</p>
              <div class="space-y-2">
                <div v-for="(child, index) in draftGirls" :key="index" class="grid grid-cols-[minmax(0,1fr)_6rem_auto] gap-2">
                  <input v-model="child.name" type="text" maxlength="120" placeholder="Nombre" class="block w-full rounded-xl border border-slate-300/90 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200/70" />
                  <input v-model="child.age" type="number" min="0" max="17" placeholder="Edad" class="block w-full rounded-xl border border-slate-300/90 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200/70" />
                  <button type="button" class="rounded-lg border border-red-200 px-2 py-2 text-red-700 hover:bg-red-50" aria-label="Quitar niña" @click="removeChild('girls', index)">
                    <Trash2 class="size-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <AppButton type="button" variant="secondary" size="sm" class="mt-3" @click="addChild('girls')">
                <Plus class="size-4" aria-hidden="true" /> Agregar niña
              </AppButton>
            </div>

            <div class="rounded-xl border border-sky-200/70 bg-sky-50/30 p-3">
              <p class="mb-3 text-xs font-semibold uppercase tracking-wider text-sky-700">Niños</p>
              <div class="space-y-2">
                <div v-for="(child, index) in draftBoys" :key="index" class="grid grid-cols-[minmax(0,1fr)_6rem_auto] gap-2">
                  <input v-model="child.name" type="text" maxlength="120" placeholder="Nombre" class="block w-full rounded-xl border border-slate-300/90 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200/70" />
                  <input v-model="child.age" type="number" min="0" max="17" placeholder="Edad" class="block w-full rounded-xl border border-slate-300/90 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200/70" />
                  <button type="button" class="rounded-lg border border-red-200 px-2 py-2 text-red-700 hover:bg-red-50" aria-label="Quitar niño" @click="removeChild('boys', index)">
                    <Trash2 class="size-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <AppButton type="button" variant="secondary" size="sm" class="mt-3" @click="addChild('boys')">
                <Plus class="size-4" aria-hidden="true" /> Agregar niño
              </AppButton>
            </div>
          </div>
          <AppAlert v-if="sectionError" variant="error">{{ sectionError }}</AppAlert>
          <AppButton type="submit" :loading="savingSection === 'children'">Guardar niñas y niños</AppButton>
        </form>
      </article>

      <!-- Equipos -->
      <article class="rounded-xl border border-slate-200/80 bg-slate-50/40 p-4">
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-2">
            <Shirt class="size-4 text-slate-700" aria-hidden="true" />
            <div>
              <h3 class="text-sm font-semibold text-slate-900">Equipos de fútbol</h3>
              <p class="text-xs text-slate-500">Puedes mezclar participantes e infantiles. Solo se guardan nombres.</p>
            </div>
          </div>
          <AppButton variant="ghost" size="sm" @click="editing === 'teams' ? cancelEdit() : startEdit('teams')">
            {{ editing === 'teams' ? 'Cancelar' : (details.footballTeams.length ? 'Editar' : 'Agregar') }}
          </AppButton>
        </div>

        <div v-if="editing !== 'teams'" class="mt-3 grid gap-3 md:grid-cols-2">
          <div
            v-for="(team, index) in details.footballTeams"
            :key="`team-${index}`"
            class="rounded-xl border border-slate-200 bg-white p-3"
          >
            <p class="font-medium text-slate-900">{{ team.name }}</p>
            <p class="mt-1 text-sm text-slate-600">
              {{ team.players.length ? team.players.join(', ') : 'Sin jugadores.' }}
            </p>
          </div>
          <p v-if="details.footballTeams.length === 0" class="text-sm text-slate-500">Sin equipos.</p>
        </div>

        <form v-else class="mt-4 space-y-4" @submit.prevent="saveSection('teams')">
          <div
            v-for="(team, teamIndex) in draftTeams"
            :key="teamIndex"
            class="rounded-xl border border-slate-200 bg-white p-4"
          >
            <div class="flex items-start gap-3">
              <label class="block min-w-0 flex-1">
                <span class="mb-1 block text-xs font-medium text-slate-700">Nombre del equipo</span>
                <input v-model="team.name" type="text" maxlength="120" placeholder="Ej. Los Amigos" class="block w-full rounded-xl border border-slate-300/90 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200/70" />
              </label>
              <button type="button" class="mt-6 rounded-lg border border-red-200 px-2 py-2 text-red-700 hover:bg-red-50" aria-label="Quitar equipo" @click="removeTeam(teamIndex)">
                <Trash2 class="size-4" aria-hidden="true" />
              </button>
            </div>

            <div class="mt-3">
              <p class="mb-2 text-xs font-medium text-slate-700">Jugadores</p>
              <div class="flex flex-wrap gap-2">
                <span
                  v-for="(player, playerIndex) in team.players"
                  :key="`${player}-${playerIndex}`"
                  class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 ring-1 ring-emerald-600/15"
                >
                  {{ player }}
                  <button type="button" class="rounded-full px-1 text-emerald-700 hover:bg-emerald-100" :aria-label="`Quitar ${player}`" @click="removePlayerFromTeam(teamIndex, playerIndex)">×</button>
                </span>
                <span v-if="team.players.length === 0" class="text-xs text-slate-500">Sin jugadores.</span>
              </div>
            </div>

            <div class="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
              <label class="block">
                <span class="mb-1 block text-xs font-medium text-slate-700">Agregar desde participantes o infantiles</span>
                <select v-model="team.picker" class="block w-full rounded-xl border border-slate-300/90 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200/70">
                  <option value="">Selecciona un nombre…</option>
                  <optgroup label="Participantes inscritos">
                    <option v-for="name in participantNames" :key="`p-${name}`" :value="`p:${name}`">{{ name }}</option>
                  </optgroup>
                  <optgroup label="Infantiles">
                    <option v-for="name in childNames" :key="`c-${name}`" :value="`c:${name}`">{{ name }}</option>
                  </optgroup>
                </select>
              </label>
              <div class="flex items-end">
                <AppButton type="button" variant="secondary" size="sm" @click="addPlayerToTeam(teamIndex, 'picker')">Agregar</AppButton>
              </div>
            </div>

            <div class="mt-2 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
              <label class="block">
                <span class="mb-1 block text-xs font-medium text-slate-700">O escribir un nombre</span>
                <input v-model="team.manual" type="text" maxlength="120" placeholder="Nombre manual" class="block w-full rounded-xl border border-slate-300/90 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200/70" @keydown.enter.prevent="addPlayerToTeam(teamIndex, 'manual')" />
              </label>
              <div class="flex items-end">
                <AppButton type="button" variant="secondary" size="sm" @click="addPlayerToTeam(teamIndex, 'manual')">Agregar nombre</AppButton>
              </div>
            </div>

            <p class="mt-2 text-xs text-slate-500">
              Los infantiles aparecen aquí después de guardarlos en la sección “Niñas y niños”.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <AppButton type="button" variant="secondary" size="sm" @click="addTeam">
              <Plus class="size-4" aria-hidden="true" />
              Agregar equipo
            </AppButton>
            <AppButton type="submit" :loading="savingSection === 'teams'">Guardar equipos</AppButton>
          </div>
          <AppAlert v-if="sectionError" variant="error">{{ sectionError }}</AppAlert>
        </form>
      </article>
    </div>
  </section>
</template>
