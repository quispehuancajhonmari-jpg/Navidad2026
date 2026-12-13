<script setup lang="ts">
definePageMeta({ middleware: ['admin'] })
import { computed, ref } from 'vue'
import { Plus, Calendar } from '@lucide/vue'
import { useAdmin } from '../../../composables/useAdmin'
import { useFormErrors } from '../../../composables/useFormErrors'

useHead({ title: 'Eventos' })

const { listEvents, createEvent, deleteEvent } = useAdmin()
const eventsData = await useAsyncData('admin-events', listEvents)
const events = computed(() => eventsData.data.value?.events ?? [])
const loading = eventsData.pending.value
const error = eventsData.error.value

const formOpen = ref(false)
const submitting = ref(false)
const newName = ref('')
const newYear = ref(String(new Date().getFullYear()))
const newEventDate = ref('')
const newBudget = ref('')
const createError = ref('')
const createErrors = useFormErrors()
const deleteLoading = ref<string | null>(null)

async function onCreate() {
  createError.value = ''
  createErrors.clear()
  submitting.value = true
  try {
    await createEvent({
      name: newName.value,
      year: Number(newYear.value),
      eventDate: newEventDate.value || null,
      budget: newBudget.value ? Number(newBudget.value) : null,
    })
    newName.value = ''
    newYear.value = String(new Date().getFullYear())
    newEventDate.value = ''
    newBudget.value = ''
    formOpen.value = false
    await eventsData.refresh()
  } catch (e: any) {
    createError.value = createErrors.setError(e, 'No se pudo crear el evento')
  } finally {
    submitting.value = false
  }
}

async function onDelete(id: string, name: string) {
  if (!confirm(`¿Eliminar el evento "${name}"?\nNo debe tener sorteos ejecutados.`)) return
  deleteLoading.value = id
  try {
    await deleteEvent(id)
    await eventsData.refresh()
  } catch (e: any) {
    alert(e?.data?.message || e?.statusMessage || 'No se pudo eliminar el evento')
  } finally {
    deleteLoading.value = null
  }
}

function statusClass(status: string): string {
  switch (status) {
    case 'drawn':
    case 'active':
      return 'bg-emerald-50 text-emerald-700'
    case 'ready':
      return 'bg-sky-50 text-sky-700'
    case 'draft':
      return 'bg-slate-50 text-slate-700'
    case 'cancelled':
    case 'finished':
      return 'bg-rose-50 text-rose-700'
    default:
      return 'bg-slate-50 text-slate-700'
  }
}
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      badge="Taller de Santa · Sorteos"
      title="Eventos"
      description="Los eventos agrupan a los participantes inscritos para un sorteo de un año."
    >
      <template #actions>
        <AppButton variant="festive" @click="formOpen = !formOpen">
          <Calendar class="size-4" aria-hidden="true" />
          {{ formOpen ? 'Cancelar' : 'Nuevo evento' }}
        </AppButton>
      </template>
    </PageHeader>

    <AppAlert v-if="error" variant="error" title="Error">{{ error.message }}</AppAlert>

    <section
      v-if="formOpen"
      class="stagger-2 relative overflow-hidden rounded-2xl border border-amber-300/45 bg-white/95 p-5 shadow-sm sm:p-6"
    >
      <div aria-hidden="true" class="candy-stripe absolute inset-x-0 top-0 h-1.5" />
      <h2 class="mb-4 text-sm font-semibold text-slate-900">Crear evento</h2>
      <form @submit.prevent="onCreate" class="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <AppField label="Nombre" name="name" v-model="newName" placeholder="Sorteo Navidad 2026" required :error="createErrors.errorFor('name')" />
        <AppField label="Año" name="year" v-model="newYear" type="number" min="2000" max="2100" required :error="createErrors.errorFor('year')" />
        <AppField label="Fecha del evento" name="eventDate" v-model="newEventDate" type="date" :error="createErrors.errorFor('eventDate')" />
        <AppField label="Presupuesto" name="budget" v-model="newBudget" type="number" min="0" placeholder="0" :error="createErrors.errorFor('budget')" />
        <div class="col-span-full flex items-center gap-2 pt-1">
          <AppButton type="submit" :loading="submitting">Crear evento</AppButton>
          <AppButton type="button" variant="ghost" @click="formOpen = false">Cancelar</AppButton>
        </div>
        <AppAlert v-if="createError" class="col-span-full" variant="error">{{ createError }}</AppAlert>
      </form>
    </section>

    <section class="stagger-2 relative overflow-hidden rounded-2xl border border-emerald-900/10 bg-white/95 shadow-sm">
      <div aria-hidden="true" class="h-1 w-full bg-gradient-to-r from-emerald-700 via-teal-600 to-amber-400" />
      <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <h2 class="text-sm font-semibold text-slate-900">Listado de eventos</h2>
        <span class="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-600/15">
          {{ events.length }}
        </span>
      </div>

      <div v-if="events.length === 0" class="p-5">
        <EmptyState title="No hay eventos" description="Crea el primer evento desde el formulario de arriba." />
      </div>

      <div v-else>
        <div class="hidden overflow-x-auto sm:block">
          <table class="w-full border-collapse text-left text-sm">
            <caption class="sr-only">Listado de eventos</caption>
            <thead>
              <tr class="border-b border-slate-200 bg-slate-50/70">
                <th scope="col" class="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Nombre</th>
                <th scope="col" class="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">Año</th>
                <th scope="col" class="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">Fecha</th>
                <th scope="col" class="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">Presupuesto</th>
                <th scope="col" class="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">Estado</th>
                <th scope="col" class="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">Inscritos</th>
                <th scope="col" class="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">Acciones</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="domainEvent in events" :key="domainEvent.id" class="transition-colors hover:bg-emerald-50/30">
                <td class="px-5 py-3.5 font-medium text-slate-900">{{ domainEvent.name }}</td>
                <td class="px-5 py-3.5 text-center font-mono text-xs text-slate-900">{{ domainEvent.year }}</td>
                <td class="whitespace-nowrap px-5 py-3.5 text-center text-slate-500">{{ domainEvent.eventDate || '—' }}</td>
                <td class="whitespace-nowrap px-5 py-3.5 text-right text-slate-600">
                  {{ domainEvent.budget !== null ? domainEvent.budget.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' }) : '—' }}
                </td>
                <td class="px-5 py-3.5 text-center">
                  <span
                    class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ring-black/5"
                    :class="statusClass(domainEvent.status)"
                  >
                    {{ domainEvent.status }}
                  </span>
                </td>
                <td class="px-5 py-3.5 text-center">
                  <span class="rounded-md bg-amber-50 px-2 py-0.5 font-mono text-xs font-semibold text-amber-900 ring-1 ring-amber-500/20">
                    {{ domainEvent.memberCount }}
                  </span>
                </td>
                <td class="whitespace-nowrap px-5 py-3.5 text-right">
                  <NuxtLink
                    :to="`/admin/events/${domainEvent.id}`"
                    class="mr-3 text-sm font-semibold text-emerald-700 hover:text-emerald-900 hover:underline"
                  >
                    Abrir
                  </NuxtLink>
                  <AppButton variant="danger" size="sm" :loading="deleteLoading === domainEvent.id" @click="onDelete(domainEvent.id, domainEvent.name)">
                    Eliminar
                  </AppButton>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <ul class="divide-y divide-slate-100 sm:hidden">
          <li v-for="domainEvent in events" :key="domainEvent.id" class="space-y-3 p-4">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <p class="font-semibold text-slate-900">{{ domainEvent.name }}</p>
                <p class="mt-0.5 text-xs text-slate-500">
                  {{ domainEvent.year }} · {{ domainEvent.eventDate || 'Sin fecha' }}
                </p>
                <p class="mt-1 text-xs text-slate-500">
                  {{ domainEvent.budget !== null ? domainEvent.budget.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' }) : 'Sin presupuesto' }}
                </p>
              </div>
              <div class="flex shrink-0 flex-col items-end gap-1.5">
                <span
                  class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ring-black/5"
                  :class="statusClass(domainEvent.status)"
                >
                  {{ domainEvent.status }}
                </span>
                <span class="rounded-md bg-amber-50 px-2 py-0.5 font-mono text-xs font-semibold text-amber-900 ring-1 ring-amber-500/20">
                  {{ domainEvent.memberCount }} inscritos
                </span>
              </div>
            </div>
            <div class="flex items-center justify-end gap-2">
              <NuxtLink
                :to="`/admin/events/${domainEvent.id}`"
                class="rounded-lg px-2.5 py-1.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 hover:text-emerald-900"
              >
                Abrir
              </NuxtLink>
              <AppButton variant="danger" size="sm" :loading="deleteLoading === domainEvent.id" @click="onDelete(domainEvent.id, domainEvent.name)">
                Eliminar
              </AppButton>
            </div>
          </li>
        </ul>
      </div>
    </section>
  </div>
</template>
