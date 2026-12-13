<script setup lang="ts">
definePageMeta({ middleware: ['admin'] })
import { computed, ref } from 'vue'
import { RefreshCw, ScrollText } from '@lucide/vue'
import { useAdmin } from '../../composables/useAdmin'

useHead({ title: 'Auditoría' })

const { auditLog } = useAdmin()
const limit = ref('50')
const entityType = ref('')

const auditData = await useAsyncData('admin-audit', () => auditLog({ limit: limit.value }))
const entries = computed(() => auditData.data.value?.entries ?? [])
const total = computed(() => auditData.data.value?.total ?? 0)
const available = computed(() => auditData.data.value?.available ?? false)
const error = auditData.error.value

async function onRefresh() {
  await auditData.refresh()
}

function formatMetadata(metadata: Record<string, unknown>): string {
  const entries = Object.entries(metadata ?? {})
  if (entries.length === 0) return '—'
  return entries.map(([key, value]) => `${key}=${String(value)}`).join(', ')
}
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

      <div v-if="entries.length === 0" class="p-5">
        <EmptyState
          title="Sin acciones registradas"
          description="Las acciones administrativas aparecerán aquí en cuanto se ejecuten."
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
                  <span class="rounded-md bg-emerald-50 px-2 py-0.5 font-mono text-xs font-medium text-emerald-800 ring-1 ring-emerald-600/15">
                    {{ entry.action }}
                  </span>
                </td>
                <td class="px-5 py-3.5 text-xs text-slate-500">
                  <span class="font-medium text-slate-700">{{ entry.entityType }}</span>
                  <span v-if="entry.entityId" class="ml-1 font-mono text-[10px] text-slate-400">{{ entry.entityId.slice(0, 8) }}</span>
                </td>
                <td class="px-5 py-3.5 text-xs text-slate-600">{{ formatMetadata(entry.metadata) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <ul class="divide-y divide-slate-100 sm:hidden">
          <li v-for="entry in entries" :key="entry.id" class="space-y-2 p-4 text-xs">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="rounded-md bg-emerald-50 px-2 py-0.5 font-mono font-medium text-emerald-800 ring-1 ring-emerald-600/15">
                {{ entry.action }}
              </span>
              <span class="text-slate-500">{{ new Date(entry.createdAt).toLocaleString() }}</span>
            </div>
            <p class="text-slate-500">
              <span class="font-medium text-slate-700">{{ entry.entityType }}</span>
              <span v-if="entry.entityId" class="ml-1 font-mono text-[10px] text-slate-400">{{ entry.entityId.slice(0, 8) }}</span>
            </p>
            <p class="break-words text-slate-600">{{ formatMetadata(entry.metadata) }}</p>
          </li>
        </ul>
      </div>
    </section>
  </div>
</template>
