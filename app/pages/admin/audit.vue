<script setup lang="ts">
definePageMeta({ middleware: ['admin'] })
import { computed, ref, watch } from 'vue'
import { RefreshCw, ScrollText, Filter, X } from '@lucide/vue'
import {
  auditActionLabel,
  entityTypeLabel,
  formatAuditMetadata,
  AUDIT_ACTION_LABELS,
  ENTITY_TYPE_LABELS,
} from '#shared/utils/labels'
import { useAdmin } from '~/composables/useAdmin'
import AdminSearch from '~/components/AdminSearch.vue'
import AdminSkeleton from '~/components/AdminSkeleton.vue'

useHead({ title: 'Auditoría' })

const { auditLog } = useAdmin()
const limit = ref('50')
const actionFilter = ref('')
const entityTypeFilter = ref('')
const dateFrom = ref('')
const dateTo = ref('')

const queryParams = computed(() => {
  const params: Record<string, string> = { limit: limit.value }
  if (actionFilter.value) params.action = actionFilter.value
  if (entityTypeFilter.value) params.entityType = entityTypeFilter.value
  if (dateFrom.value) params.dateFrom = dateFrom.value
  if (dateTo.value) params.dateTo = dateTo.value
  return params
})

const auditData = await useAsyncData('admin-audit', () => auditLog(queryParams.value))
const entries = computed(() => auditData.data.value?.entries ?? [])
const total = computed(() => auditData.data.value?.total ?? 0)
const available = computed(() => auditData.data.value?.available ?? false)
const error = auditData.error.value

async function onRefresh() {
  await auditData.refresh()
}

function clearFilters() {
  actionFilter.value = ''
  entityTypeFilter.value = ''
  dateFrom.value = ''
  dateTo.value = ''
}

const uniqueActions = computed(() => [...new Set(entries.value.map((e) => e.action))].sort())
const uniqueEntityTypes = computed(() => [...new Set(entries.value.map((e) => e.entityType))].sort())

const hasActiveFilters = computed(
  () => actionFilter.value || entityTypeFilter.value || dateFrom.value || dateTo.value,
)
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      badge="Taller de Santa · Registro"
      title="Auditoría"
      description="Registro append-only de las acciones administrativas. Solo los administradores pueden leerlo."
    >
      <template #actions>
        <AppButton
          variant="secondary"
          :loading="auditData.pending.value"
          @click="onRefresh"
        >
          <RefreshCw class="size-4" aria-hidden="true" />
          Actualizar
        </AppButton>
      </template>
    </PageHeader>

    <AppAlert v-if="error" variant="error" title="Error">{{ error.message }}</AppAlert>

    <AppAlert
      v-if="!available && !error"
      variant="warning"
      title="Auditoría no disponible"
    >
      La tabla <code>audit_log</code> aún no existe en la base de datos. Aplica
      <code>supabase/migrations/202612110004_audit_log.sql</code> en el panel de Supabase.
    </AppAlert>

    <section
      v-if="available"
      class="stagger-2 relative overflow-hidden rounded-2xl border border-emerald-900/10 bg-white/95 shadow-sm"
    >
      <div aria-hidden="true" class="candy-stripe h-1.5 w-full" />

      <!-- Filtros -->
      <div class="border-b border-slate-100 p-4 space-y-4">
        <div class="flex flex-wrap items-center gap-4">
          <AdminSearch
            v-model="actionFilter"
            placeholder="Filtrar por acción…"
            class="w-64"
          />
          <AdminSearch
            v-model="entityTypeFilter"
            placeholder="Filtrar por entidad…"
            class="w-64"
          />
          <div class="flex items-center gap-2">
            <label for="date-from" class="sr-only">Desde</label>
            <input
              id="date-from"
              type="date"
              v-model="dateFrom"
              class="rounded-xl border border-slate-300/90 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 w-40"
            />
            <label for="date-to" class="sr-only">Hasta</label>
            <input
              id="date-to"
              type="date"
              v-model="dateTo"
              class="rounded-xl border border-slate-300/90 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 w-40"
            />
          </div>
          <AppButton
            v-if="hasActiveFilters"
            variant="ghost"
            size="sm"
            @click="clearFilters"
            class="ml-auto"
          >
            <X class="size-3.5 mr-1.5" aria-hidden="true" />
            Limpiar filtros
          </AppButton>
        </div>
      </div>

      <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <div class="flex items-center gap-2.5">
          <span class="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-600/20">
            <ScrollText class="size-4" aria-hidden="true" />
          </span>
          <h2 class="text-sm font-semibold text-slate-900">
            {{ entries.length }} de {{ total }} acciones
          </h2>
        </div>
      </div>

      <AdminSkeleton v-if="auditData.pending.value" :rows="5" variant="table" />

      <div v-else-if="entries.length === 0" class="p-5">
        <EmptyState
          title="Sin acciones registradas"
          :description="hasActiveFilters ? 'Prueba a ajustar los filtros.' : 'Las acciones administrativas aparecerán aquí en cuanto se ejecuten.'"
        />
      </div>

      <div v-else>
        <div class="hidden overflow-x-auto sm:block">
          <table class="w-full border-collapse text-left text-sm">
            <caption class="sr-only">Registro de auditoría</caption>
            <thead>
              <tr class="border-b border-slate-200 bg-slate-50/70">
                <th scope="col" class="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Fecha</th>
                <th scope="col" class="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Acción</th>
                <th scope="col" class="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Entidad</th>
                <th scope="col" class="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Detalle</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="entry in entries" :key="entry.id" class="transition-colors hover:bg-emerald-50/30">
                <td class="whitespace-nowrap px-5 py-3.5 text-xs text-slate-500">
                  {{ new Date(entry.createdAt).toLocaleString() }}
                </td>
                <td class="px-5 py-3.5">
                  <StatusBadge kind="audit" :value="entry.action" />
                </td>
                <td class="px-5 py-3.5 text-xs text-slate-500">
                  <span class="font-medium text-slate-700">{{ entityTypeLabel(entry.entityType) }}</span>
                  <span v-if="entry.entityId" class="ml-1 font-mono text-[10px] text-slate-400">{{ entry.entityId.slice(0, 8) }}</span>
                </td>
                <td class="px-5 py-3.5 text-xs text-slate-600">{{ formatAuditMetadata(entry.metadata) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <ul class="divide-y divide-slate-100 sm:hidden">
          <li v-for="entry in entries" :key="entry.id" class="space-y-2 p-4 text-xs">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <StatusBadge kind="audit" :value="entry.action" />
              <span class="text-slate-500">{{ new Date(entry.createdAt).toLocaleString() }}</span>
            </div>
            <p class="text-slate-500">
              <span class="font-medium text-slate-700">{{ entityTypeLabel(entry.entityType) }}</span>
              <span v-if="entry.entityId" class="ml-1 font-mono text-[10px] text-slate-400">{{ entry.entityId.slice(0, 8) }}</span>
            </p>
            <p class="break-words text-slate-600">{{ formatAuditMetadata(entry.metadata) }}</p>
          </li>
        </ul>
      </div>
    </section>
  </div>
</template>
