<script setup lang="ts">
definePageMeta({ middleware: ['admin'] })
import { computed, ref } from 'vue'
import { Calendar, Users, List, RefreshCw, Trash2 } from '@lucide/vue'
import { useAdmin } from '../../../composables/useAdmin'
import { useRoute } from '#app'
import type { EnrollmentSummary } from '../../../../shared/types/admin'
import type { GenderCategory, MembershipStatus } from '../../../../shared/types/domain'

useHead({ title: 'Evento' })

const route = useRoute()
const eventId = route.params.id as string
const {
  getEvent,
  updateEvent,
  deleteEvent,
  setEventStatus,
  listEnrollments,
  addEnrollment,
  bulkEnroll,
  updateEnrollment,
  removeEnrollment,
  eventHistory,
  availableParticipants,
} = useAdmin()

const eventData = await useAsyncData(`admin-event-${eventId}`, () => getEvent(eventId))
const event = computed(() => eventData.data.value?.event)
const loading = eventData.pending.value
const error = eventData.error.value

const enrollmentsData = await useAsyncData(`admin-enrollments-${eventId}`, () => listEnrollments(eventId))
type EditableEnrollment = EnrollmentSummary & {
  editing?: boolean
  editDisplayName?: string
  editGender?: GenderCategory
  editStatus?: MembershipStatus
}
const enrollments = computed(
  () => (enrollmentsData.data.value?.enrollments ?? []) as EditableEnrollment[],
)

const historyData = await useAsyncData(`admin-history-${eventId}`, () => eventHistory(eventId))
const executions = computed(() => historyData.data.value?.executions ?? [])

const editing = ref(false)
const saving = ref(false)
const editName = ref(event.value?.name ?? '')
const editYear = ref(event.value ? String(event.value.year) : '')
const editEventDate = ref(event.value?.eventDate ?? '')
const editBudget = ref(event.value?.budget != null ? String(event.value.budget) : '')
const editError = ref('')

const adding = ref(false)
const newUserId = ref('')
const newDisplayName = ref('')
const newGender = ref('neutral')
const addError = ref('')

const bulking = ref(false)
const bulkFamilyId = ref('')
const bulkGender = ref('neutral')
const bulkError = ref('')
const bulkResult = ref<{ enrolled: number; skipped: number; totalActiveParticipants: number } | null>(null)

const availableData = await useAsyncData(`admin-available-${eventId}`, () => availableParticipants(eventId))
const available = computed(() => availableData.data.value?.participants ?? [])

const deleteLoading = ref(false)
const statusLoading = ref('')

async function onUpdateEvent() {
  editError.value = ''
  saving.value = true
  try {
    await updateEvent(eventId, {
      name: editName.value,
      year: Number(editYear.value),
      eventDate: editEventDate.value || null,
      budget: editBudget.value ? Number(editBudget.value) : null,
    })
    editing.value = false
    await eventData.refresh()
  } catch (e: any) {
    editError.value = e?.data?.message || e?.statusMessage || 'No se pudo actualizar el evento'
  } finally {
    saving.value = false
  }
}

async function onDelete() {
  if (!confirm(`¿Eliminar el evento "${event.value?.name}"?`)) return
  deleteLoading.value = true
  try {
    await deleteEvent(eventId)
    await navigateTo('/admin/events')
  } catch (e: any) {
    alert(e?.data?.message || e?.statusMessage || 'No se pudo eliminar el evento')
  } finally {
    deleteLoading.value = false
  }
}

async function onSetStatus(status: string) {
  statusLoading.value = status
  try {
    await setEventStatus(eventId, status)
    await eventData.refresh()
    await enrollmentsData.refresh()
  } catch (e: any) {
    alert(e?.data?.message || e?.statusMessage || `No se pudo cambiar el estado a ${status}`)
  } finally {
    statusLoading.value = ''
  }
}

async function onAddEnrollment() {
  addError.value = ''
  adding.value = true
  try {
    await addEnrollment(eventId, {
      userId: newUserId.value,
      displayName: newDisplayName.value || undefined,
      genderCategory: newGender.value,
    })
    newUserId.value = ''
    newDisplayName.value = ''
    newGender.value = 'neutral'
    await enrollmentsData.refresh()
    await availableData.refresh()
    await eventData.refresh()
  } catch (e: any) {
    addError.value = e?.data?.message || e?.statusMessage || 'No se pudo inscribir al participante'
  } finally {
    adding.value = false
  }
}

async function onBulkEnroll() {
  bulkError.value = ''
  bulking.value = true
  try {
    bulkResult.value = await bulkEnroll(eventId, {
      familyId: bulkFamilyId.value || undefined,
      genderCategory: bulkGender.value,
    })
    await enrollmentsData.refresh()
    await availableData.refresh()
    await eventData.refresh()
  } catch (e: any) {
    bulkError.value = e?.data?.message || e?.statusMessage || 'No se pudo inscribir en bloque'
  } finally {
    bulking.value = false
  }
}

async function onUpdateEnrollment(member: any) {
  try {
    await updateEnrollment(eventId, member.id, {
      displayNameSnapshot: member.editDisplayName || undefined,
      genderCategory: member.editGender,
      membershipStatus: member.editStatus,
    })
    member.editing = false
    await enrollmentsData.refresh()
    await eventData.refresh()
  } catch (e: any) {
    alert(e?.data?.message || e?.statusMessage || 'No se pudo actualizar la inscripción')
  }
}

async function onRemoveEnrollment(member: any) {
  if (!confirm(`¿Eliminar la inscripción de ${member.displayNameSnapshot}?`)) return
  try {
    await removeEnrollment(eventId, member.id)
    await enrollmentsData.refresh()
    await availableData.refresh()
    await eventData.refresh()
  } catch (e: any) {
    alert(e?.data?.message || e?.statusMessage || 'No se pudo eliminar la inscripción')
  }
}

const statusOptions = computed(() => {
  const current = event.value?.status ?? 'draft'
  const map: Record<string, string[]> = {
    draft: ['ready', 'cancelled'],
    ready: ['draft', 'drawn', 'cancelled'],
    drawn: ['ready', 'active', 'cancelled'],
    active: ['finished', 'cancelled'],
    finished: [],
    cancelled: ['draft'],
  }
  return map[current] ?? []
})
</script>

<template>
  <div v-if="!loading && event" class="space-y-6">
    <PageHeader
      badge="Detalle de evento"
      title="Evento"
      :highlight="event.name"
      description="Administración del evento, inscripciones e historial de sorteos."
      back-to="/admin/events"
      back-label="Volver a eventos"
    />

    <AppAlert v-if="error" variant="error" title="Error">{{ error.message }}</AppAlert>

    <section class="stagger-2 relative overflow-hidden rounded-2xl border border-emerald-900/10 bg-white/95 p-5 shadow-sm sm:p-6">
      <div aria-hidden="true" class="candy-stripe absolute inset-x-0 top-0 h-1.5" />

      <div class="mb-4 flex items-center justify-between">
        <h2 class="text-sm font-semibold text-slate-900">Datos del evento</h2>
        <AppButton variant="ghost" size="sm" @click="editing = !editing">
          {{ editing ? 'Cancelar' : 'Editar' }}
        </AppButton>
      </div>

      <form v-if="editing" @submit.prevent="onUpdateEvent" class="mb-5 grid items-end gap-3 rounded-xl border border-amber-200/70 bg-amber-50/30 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <AppField label="Nombre" name="name" v-model="editName" required />
        <AppField label="Año" name="year" v-model="editYear" type="number" min="2000" max="2100" required />
        <AppField label="Fecha" name="eventDate" v-model="editEventDate" type="date" />
        <AppField label="Presupuesto" name="budget" v-model="editBudget" type="number" min="0" placeholder="0" />
        <div class="col-span-full flex items-center gap-2">
          <AppButton type="submit" :loading="saving">Guardar</AppButton>
        </div>
        <AppAlert v-if="editError" class="col-span-full" variant="error">{{ editError }}</AppAlert>
      </form>

      <dl class="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <div class="rounded-xl border border-emerald-900/10 bg-gradient-to-b from-slate-50/90 to-emerald-50/20 p-3.5">
          <dt class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Nombre</dt>
          <dd class="mt-1 font-semibold text-slate-900">{{ event.name }}</dd>
        </div>
        <div class="rounded-xl border border-emerald-900/10 bg-gradient-to-b from-slate-50/90 to-emerald-50/20 p-3.5">
          <dt class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Año</dt>
          <dd class="mt-1 font-mono font-semibold text-slate-900">{{ event.year }}</dd>
        </div>
        <div class="rounded-xl border border-emerald-900/10 bg-gradient-to-b from-slate-50/90 to-emerald-50/20 p-3.5">
          <dt class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Fecha</dt>
          <dd class="mt-1 font-medium text-slate-900">{{ event.eventDate || '—' }}</dd>
        </div>
        <div class="rounded-xl border border-emerald-900/10 bg-gradient-to-b from-slate-50/90 to-emerald-50/20 p-3.5">
          <dt class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Presupuesto</dt>
          <dd class="mt-1 font-medium text-slate-900">
            {{ event.budget !== null ? event.budget.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' }) : '—' }}
          </dd>
        </div>
        <div class="rounded-xl border border-emerald-900/10 bg-slate-50/70 p-3.5 sm:col-span-2">
          <dt class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Estado</dt>
          <div class="mt-1.5 flex flex-wrap items-center gap-2">
            <span
              class="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-emerald-800 ring-1 ring-emerald-600/20"
              data-testid="event-status"
            >{{ event.status }}</span>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="s in statusOptions"
                :key="s"
                type="button"
                :disabled="statusLoading === s"
                class="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 shadow-xs transition hover:border-emerald-300 hover:bg-emerald-50 disabled:opacity-50"
                @click="onSetStatus(s)"
              >
                {{ s }}
              </button>
            </div>
          </div>
        </div>
        <div class="rounded-xl border border-emerald-900/10 bg-slate-50/70 p-3.5">
          <dt class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Inscritos</dt>
          <dd class="mt-1.5 font-mono text-lg font-bold text-slate-900" data-testid="event-member-count">
            {{ event.memberCount }}
          </dd>
        </div>
        <div class="rounded-xl border border-emerald-900/10 bg-slate-50/70 p-3.5">
          <dt class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Ejecuciones de sorteo</dt>
          <dd class="mt-1.5 font-mono text-lg font-bold text-slate-900">{{ executions.length }}</dd>
        </div>
      </dl>

      <div class="mt-5 border-t border-slate-100 pt-4">
        <AppButton
          variant="danger"
          size="sm"
          :loading="deleteLoading"
          @click="onDelete"
        >
          <Trash2 class="size-4" aria-hidden="true" />
          <span>Eliminar evento</span>
        </AppButton>
      </div>
    </section>

    <section class="stagger-3 relative overflow-hidden rounded-2xl border border-emerald-900/10 bg-white/95 p-5 shadow-sm sm:p-6">
      <div aria-hidden="true" class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-600 to-emerald-400" />

      <div class="mb-4 flex items-center justify-between">
        <h2 class="text-sm font-semibold text-slate-900">Inscripciones</h2>
        <span class="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-600/15">
          {{ enrollments.length }}
        </span>
      </div>

      <div class="mb-5 grid gap-4 lg:grid-cols-3">
        <article class="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4">
          <h3 class="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Inscripción individual</h3>
          <form @submit.prevent="onAddEnrollment" class="space-y-3">
            <AppField label="Usuario (UUID)" name="userId" v-model="newUserId" placeholder="UUID del participante" required />
            <AppField label="Nombre para el evento" name="displayName" v-model="newDisplayName" placeholder="opcional" />
            <AppField label="Género" name="gender" v-model="newGender" type="text" />
            <AppButton type="submit" block :loading="adding">Inscribir</AppButton>
            <AppAlert v-if="addError" variant="error">{{ addError }}</AppAlert>
          </form>
        </article>

        <article class="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4">
          <h3 class="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Inscripción en bloque</h3>
          <form @submit.prevent="onBulkEnroll" class="space-y-3">
            <AppField label="Familia (opcional)" name="familyId" v-model="bulkFamilyId" placeholder="filtrar por familia" />
            <AppField label="Género" name="gender" v-model="bulkGender" type="text" />
            <AppButton type="submit" block :loading="bulking">Inscribir disponibles</AppButton>
            <AppAlert v-if="bulkError" variant="error">{{ bulkError }}</AppAlert>
          </form>
          <div v-if="bulkResult" class="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-800" data-testid="bulk-result">
            Inscritas {{ bulkResult.enrolled }} de {{ bulkResult.totalActiveParticipants }} disponibles
            (omitidas {{ bulkResult.skipped }}).
          </div>
        </article>

        <article class="flex flex-col rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4">
          <div class="mb-3 flex items-center justify-between">
            <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-500">Participantes disponibles</h3>
            <span class="rounded-full bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200">
              {{ available.length }}
            </span>
          </div>
          <ul class="max-h-52 flex-1 space-y-1.5 overflow-y-auto text-sm">
            <li v-for="p in available" :key="p.id" class="rounded-lg border border-slate-200/70 bg-white px-2.5 py-1.5">
              <span class="font-medium text-slate-900">{{ p.username }}</span>
              <span class="ml-2 text-xs text-slate-500">{{ p.displayName || '' }}</span>
            </li>
            <li v-if="available.length === 0" class="px-2 py-2 text-xs text-slate-400">Todos los participantes activos ya están inscritos.</li>
          </ul>
        </article>
      </div>

      <div class="overflow-x-auto rounded-xl border border-slate-200/80">
        <table class="w-full border-collapse text-left text-sm">
          <thead>
            <tr class="border-b border-slate-200 bg-slate-50/70">
              <th class="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Usuario</th>
              <th class="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Nombre en el evento</th>
              <th class="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Familia</th>
              <th class="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">Género</th>
              <th class="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">Estado</th>
              <th class="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">Acciones</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="member in enrollments" :key="member.id" class="transition-colors hover:bg-emerald-50/30" data-testid="enrollment-row">
              <td class="px-4 py-3 font-medium text-slate-900">{{ member.username }}</td>
              <td class="px-4 py-3 text-slate-600">{{ member.displayNameSnapshot }}</td>
              <td class="px-4 py-3 text-slate-500">{{ member.familyName || '—' }}</td>
              <td class="px-4 py-3 text-center capitalize text-slate-500">{{ member.genderCategory }}</td>
              <td class="px-4 py-3 text-center">
                <span
                  class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                  :class="
                    member.membershipStatus === 'active'
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/15'
                      : 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/15'
                  "
                >
                  {{ member.membershipStatus }}
                </span>
              </td>
              <td class="whitespace-nowrap px-4 py-3 text-right">
                <template v-if="!member.editing">
                  <AppButton variant="ghost" size="sm" class="mr-1" @click="member.editing = true">Editar</AppButton>
                  <AppButton variant="danger" size="sm" @click="onRemoveEnrollment(member)">Eliminar</AppButton>
                </template>
                <template v-else>
                  <form @submit.prevent="() => onUpdateEnrollment(member)" class="flex flex-wrap justify-end gap-2">
                    <input v-model="member.editDisplayName" class="rounded-lg border border-slate-300 px-2 py-1 text-sm" />
                    <select v-model="member.editGender" class="rounded-lg border border-slate-300 px-2 py-1 text-sm">
                      <option value="neutral">Neutral</option>
                      <option value="female">Femenino</option>
                      <option value="male">Masculino</option>
                    </select>
                    <select v-model="member.editStatus" class="rounded-lg border border-slate-300 px-2 py-1 text-sm">
                      <option value="active">Activo</option>
                      <option value="inactive">Inactivo</option>
                    </select>
                    <AppButton type="submit" variant="primary" size="sm">Guardar</AppButton>
                    <AppButton type="button" variant="ghost" size="sm" @click="member.editing = false">Cancelar</AppButton>
                  </form>
                </template>
              </td>
            </tr>
            <tr v-if="enrollments.length === 0">
              <td colspan="6" class="px-4 py-8 text-center text-slate-500">Sin inscritos. Agrega participantes desde arriba.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="stagger-4 relative overflow-hidden rounded-2xl border border-emerald-900/10 bg-white/95 p-5 shadow-sm sm:p-6">
      <div aria-hidden="true" class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-red-700 via-red-500 to-amber-400" />

      <div class="mb-4 flex items-center justify-between">
        <h2 class="text-sm font-semibold text-slate-900">Historial de sorteos</h2>
        <AppButton variant="ghost" size="sm" @click="() => { historyData.refresh() }">
          <RefreshCw class="size-3.5" aria-hidden="true" />
        </AppButton>
      </div>

      <div v-if="executions.length" class="overflow-x-auto rounded-xl border border-slate-200/80">
        <table class="w-full border-collapse text-left text-sm">
          <thead>
            <tr class="border-b border-slate-200 bg-slate-50/70">
              <th class="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">Número</th>
              <th class="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Estado</th>
              <th class="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">Iniciada</th>
              <th class="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">Completada</th>
              <th class="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">Asignaciones</th>
              <th class="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">Presentaciones</th>
              <th class="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">Vigente</th>
              <th class="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">Creada por</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="execution in executions" :key="execution.id" class="transition-colors hover:bg-emerald-50/30">
              <td class="px-4 py-3 text-center font-mono text-xs text-slate-900">{{ execution.executionNumber }}</td>
              <td class="px-4 py-3 capitalize text-slate-600">{{ execution.status }}</td>
              <td class="whitespace-nowrap px-4 py-3 text-center text-xs text-slate-500">{{ execution.startedAt }}</td>
              <td class="whitespace-nowrap px-4 py-3 text-center text-xs text-slate-500">{{ execution.completedAt || '—' }}</td>
              <td class="px-4 py-3 text-center font-mono text-xs text-slate-900">{{ execution.assignmentCount }}</td>
              <td class="px-4 py-3 text-center font-mono text-xs text-slate-900">{{ execution.presentationCount }}</td>
              <td class="px-4 py-3 text-center">
                <span
                  class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                  :class="execution.isCurrent ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/15' : 'bg-slate-100 text-slate-500'"
                >
                  {{ execution.isCurrent ? 'Sí' : 'No' }}
                </span>
              </td>
              <td class="px-4 py-3 text-right text-xs text-slate-500">{{ execution.createdByName || execution.createdBy }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <EmptyState v-else title="Sin sorteos ejecutados" description="El historial aparecerá aquí una vez se ejecute el sorteo del evento." />
    </section>
  </div>
  <LoadingSpinner v-else-if="!error" label="Cargando evento…" />
</template>
