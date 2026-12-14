<script setup lang="ts">
definePageMeta({ middleware: ['admin'] })
import { computed } from 'vue'
import { TriangleAlert } from '@lucide/vue'
import { useAdmin } from '../../../../../composables/useAdmin'
import { useRoute } from '#app'

useHead({ title: 'Ejecución de sorteo' })

const route = useRoute()
const eventId = route.params.id as string
const executionId = route.params.executionId as string
const { getExecution } = useAdmin()

const executionData = await useAsyncData(
  `admin-execution-${eventId}-${executionId}`,
  () => getExecution(eventId, executionId),
)
const execution = computed(() => executionData.data.value?.execution)
const loading = computed(() => executionData.pending.value)
const error = computed(() => executionData.error.value)
const report = computed(() => execution.value?.report ?? null)
</script>

<template>
  <div class="space-y-6">
    <!-- El error se muestra siempre: si la carga falla, la página no queda en blanco. -->
    <AppAlert
      v-if="error"
      variant="error"
      title="No se pudo cargar la ejecución"
    >
      {{ error.message }}
    </AppAlert>

    <div v-if="!loading && execution" class="space-y-6">
      <PageHeader
        badge="Ejecución de sorteo"
        title="Detalle de la ejecución"
        :highlight="`#${execution.executionNumber}`"
        description="Asignaciones calculadas, presentaciones y validación del resultado."
        :back-to="`/admin/events/${eventId}`"
        back-label="Volver al evento"
      />

      <section class="stagger-2 relative overflow-hidden rounded-2xl border border-emerald-900/10 bg-white/95 p-5 shadow-sm sm:p-6">
        <div aria-hidden="true" class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-400 via-red-500 to-emerald-600" />

        <dl class="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div class="rounded-xl border border-emerald-900/10 bg-slate-50/70 p-3.5">
            <dt class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Número</dt>
            <dd class="mt-1 font-mono text-lg font-bold text-slate-900">#{{ execution.executionNumber }}</dd>
          </div>
          <div class="rounded-xl border border-emerald-900/10 bg-slate-50/70 p-3.5">
            <dt class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Estado</dt>
            <dd class="mt-1 font-semibold capitalize text-slate-900">{{ execution.status }}</dd>
          </div>
          <div class="rounded-xl border border-emerald-900/10 bg-slate-50/70 p-3.5">
            <dt class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Vigente</dt>
            <dd class="mt-1 font-semibold text-slate-900">{{ execution.isCurrent ? 'Sí' : 'No' }}</dd>
          </div>
          <div class="rounded-xl border border-emerald-900/10 bg-slate-50/70 p-3.5">
            <dt class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Algoritmo</dt>
            <dd class="mt-1 font-mono text-sm font-semibold text-slate-900">{{ execution.algorithmVersion }}</dd>
          </div>
        </dl>
      </section>

      <!-- Resultado del sorteo -->
      <section
        v-if="report"
        class="stagger-3 relative overflow-hidden rounded-2xl border border-emerald-900/10 bg-white/95 p-5 shadow-sm sm:p-6"
        data-testid="draw-report"
      >
        <div aria-hidden="true" class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-600 to-emerald-400" />

        <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-sm font-semibold text-slate-900">Resultado del sorteo</h2>
          <span
            class="rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1"
            :class="report.maximized
              ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/15'
              : 'bg-amber-50 text-amber-700 ring-amber-600/20'"
          >
            {{ report.maximized ? 'Máximo de pares con categoría distinta alcanzado' : 'No alcanza el máximo teórico' }}
          </span>
        </div>

        <dl class="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-5">
          <div class="rounded-xl border border-emerald-900/10 bg-slate-50/70 p-3.5">
            <dt class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Pares con categoría distinta</dt>
            <dd class="mt-1 font-mono text-lg font-bold text-slate-900" data-testid="draw-cross-pairs">
              {{ report.crossGenderPairs }}
            </dd>
            <p class="mt-0.5 text-[11px] text-slate-500">Máximo posible: {{ report.maxPossibleCrossGenderPairs }}</p>
          </div>
          <div class="rounded-xl border border-emerald-900/10 bg-slate-50/70 p-3.5">
            <dt class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Excepciones</dt>
            <dd class="mt-1 font-mono text-lg font-bold text-slate-900" data-testid="draw-exceptions">
              {{ report.sameGenderPairs }}
            </dd>
            <p class="mt-0.5 text-[11px] text-slate-500">Pares del mismo género</p>
          </div>
          <div class="rounded-xl border border-emerald-900/10 bg-slate-50/70 p-3.5">
            <dt class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Pares neutros</dt>
            <dd class="mt-1 font-mono text-lg font-bold text-slate-900">
              {{ report.neutralPairs }}
            </dd>
            <p class="mt-0.5 text-[11px] text-slate-500">Sin restricción de género</p>
          </div>
          <div class="rounded-xl border border-emerald-900/10 bg-slate-50/70 p-3.5">
            <dt class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Cadena del sorteo</dt>
            <dd class="mt-1 font-mono text-lg font-bold text-slate-900" data-testid="draw-cycle-count">
              {{ report.cycleCount ?? '—' }}
            </dd>
            <p class="mt-0.5 text-[11px] text-slate-500">
              {{ (report.cycleCount ?? 0) === 1 ? 'Un solo ciclo (sin devolverse)' : `ciclo(s) · ${report.mutualPairs ?? 0} mutuo(s)` }}
            </p>
          </div>
          <div class="rounded-xl border border-emerald-900/10 bg-slate-50/70 p-3.5">
            <dt class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Participantes</dt>
            <dd class="mt-1 font-mono text-lg font-bold text-slate-900">
              {{ report.totalParticipants }}
            </dd>
            <p class="mt-0.5 text-[11px] text-slate-500">
              {{ report.categoryCounts.female }} ♀ · {{ report.categoryCounts.male }} ♂ · {{ report.categoryCounts.neutral }} neutro
            </p>
          </div>
        </dl>

        <div
          v-if="report.warnings?.length"
          class="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900"
          data-testid="draw-warnings"
        >
          <p class="mb-1 flex items-center gap-1.5 font-semibold">
            <TriangleAlert class="size-4" aria-hidden="true" />
            Advertencias
          </p>
          <ul class="list-disc space-y-0.5 pl-5">
            <li v-for="warning in report.warnings" :key="warning">{{ warning }}</li>
          </ul>
        </div>

        <div
          v-if="report.exceptions?.length"
          class="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900"
          data-testid="draw-exception-list"
        >
          <p class="mb-1 font-semibold">Excepciones documentadas</p>
          <ul class="list-disc space-y-0.5 pl-5">
            <li v-for="exception in report.exceptions" :key="`${exception.giverId}-${exception.receiverId}`">
              {{ exception.detail }}
            </li>
          </ul>
        </div>
      </section>

      <section class="stagger-4 relative overflow-hidden rounded-2xl border border-emerald-900/10 bg-white/95 p-5 shadow-sm sm:p-6">
        <div aria-hidden="true" class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-600 to-emerald-400" />

        <div class="mb-4 flex items-center justify-between">
          <h2 class="text-sm font-semibold text-slate-900">Asignaciones</h2>
          <span class="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-600/15">
            {{ execution.assignments.length }}
          </span>
        </div>

        <div class="hidden overflow-x-auto rounded-xl border border-slate-200/80 sm:block">
          <table class="w-full border-collapse text-left text-sm">
            <caption class="sr-only">Asignaciones del sorteo</caption>
            <thead>
              <tr class="border-b border-slate-200 bg-slate-50/70">
                <th scope="col" class="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Entrega</th>
                <th scope="col" class="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Recibe</th>
                <th scope="col" class="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">Categoría</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="assignment in execution.assignments" :key="assignment.id" class="transition-colors hover:bg-emerald-50/30" data-testid="assignment-row">
                <td class="px-4 py-3 font-medium text-slate-900">{{ assignment.giverName }}</td>
                <td class="px-4 py-3 text-slate-600">{{ assignment.receiverName }}</td>
                <td class="px-4 py-3 text-center text-xs capitalize text-slate-500">
                  {{ assignment.giverCategory }} → {{ assignment.receiverCategory }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <ul class="divide-y divide-slate-100 rounded-xl border border-slate-200/80 sm:hidden">
          <li v-for="assignment in execution.assignments" :key="assignment.id" class="space-y-1 p-4 text-sm">
            <p class="text-slate-500">
              <span class="font-semibold text-slate-900">{{ assignment.giverName }}</span>
              →
              <span class="font-semibold text-slate-900">{{ assignment.receiverName }}</span>
            </p>
            <p class="text-xs capitalize text-slate-500">
              {{ assignment.giverCategory }} → {{ assignment.receiverCategory }}
            </p>
          </li>
        </ul>
      </section>

      <section class="stagger-5 relative overflow-hidden rounded-2xl border border-emerald-900/10 bg-white/95 p-5 shadow-sm sm:p-6">
        <div aria-hidden="true" class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-red-700 via-red-500 to-amber-400" />

        <div class="mb-4 flex items-center justify-between">
          <h2 class="text-sm font-semibold text-slate-900">Presentaciones (ruletas)</h2>
          <span class="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-red-600/15">
            {{ execution.presentations.length }}
          </span>
        </div>

        <div class="hidden overflow-x-auto rounded-xl border border-slate-200/80 sm:block">
          <table class="w-full border-collapse text-left text-sm">
            <caption class="sr-only">Presentaciones del sorteo</caption>
            <thead>
              <tr class="border-b border-slate-200 bg-slate-50/70">
                <th scope="col" class="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Participante</th>
                <th scope="col" class="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">Duración</th>
                <th scope="col" class="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">Estado</th>
                <th scope="col" class="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">Revelación</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="presentation in execution.presentations" :key="presentation.id" class="transition-colors hover:bg-emerald-50/30" data-testid="presentation-row">
                <td class="px-4 py-3 font-medium text-slate-900">{{ presentation.participantName }}</td>
                <td class="px-4 py-3 text-center font-mono text-xs text-slate-700">
                  {{ (presentation.animationDurationMs / 1000).toFixed(1) }} s
                </td>
                <td class="px-4 py-3 text-center text-xs capitalize text-slate-500">{{ presentation.presentationStatus }}</td>
                <td class="px-4 py-3 text-center text-xs text-slate-500">{{ presentation.revealAt || '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <ul class="divide-y divide-slate-100 rounded-xl border border-slate-200/80 sm:hidden">
          <li v-for="presentation in execution.presentations" :key="presentation.id" class="space-y-1 p-4 text-sm">
            <div class="flex items-center justify-between gap-3">
              <p class="font-semibold text-slate-900">{{ presentation.participantName }}</p>
              <span class="shrink-0 font-mono text-xs text-slate-700">
                {{ (presentation.animationDurationMs / 1000).toFixed(1) }} s
              </span>
            </div>
            <p class="text-xs capitalize text-slate-500">{{ presentation.presentationStatus }}</p>
            <p class="text-xs text-slate-500">Revelación: {{ presentation.revealAt || '—' }}</p>
          </li>
        </ul>
      </section>
    </div>

    <LoadingSpinner v-else-if="!error" label="Cargando ejecución…" />
  </div>
</template>
