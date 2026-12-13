<script setup lang="ts">
definePageMeta({ middleware: ['admin'] })
import { computed, ref } from 'vue'
import { Edit2, Trash2, Mail, ShieldAlert } from '@lucide/vue'
import { useAdmin } from '../../../composables/useAdmin'
import { useFormErrors } from '../../../composables/useFormErrors'
import { useRoute } from '#app'

useHead({ title: 'Familia' })

const route = useRoute()
const familyId = route.params.id as string
const { getFamily, updateFamily, deleteFamily } = useAdmin()

const familyData = await useAsyncData(`admin-family-${familyId}`, () => getFamily(familyId))
const family = computed(() => familyData.data.value)
const loading = familyData.pending.value
const error = familyData.error.value

const editing = ref(false)
const editName = ref(family.value?.name ?? '')
const editDescription = ref(family.value?.description ?? '')
const editError = ref('')
const editErrors = useFormErrors()
const saving = ref(false)
const deleteLoading = ref(false)

async function onUpdate() {
  editError.value = ''
  editErrors.clear()
  saving.value = true
  try {
    await updateFamily(familyId, { name: editName.value, description: editDescription.value || null })
    editing.value = false
    await familyData.refresh()
  } catch (e: any) {
    editError.value = editErrors.setError(e, 'No se pudo actualizar la familia')
  } finally {
    saving.value = false
  }
}

async function onDelete() {
  if (!confirm(`¿Eliminar la familia "${family.value?.name}"?\nNo debe tener participantes ni historial de eventos.`)) return
  deleteLoading.value = true
  try {
    await deleteFamily(familyId)
    await navigateTo('/admin/families')
  } catch (e: any) {
    alert(e?.data?.message || e?.statusMessage || 'No se pudo eliminar la familia')
  } finally {
    deleteLoading.value = false
  }
}
</script>

<template>
  <div v-if="!loading && family" class="space-y-6">
    <PageHeader
      badge="Detalle de familia"
      title="Familia"
      :highlight="family.name"
      description="Gestión de datos y composición de la familia."
      back-to="/admin/families"
      back-label="Volver a familias"
    />

    <AppAlert v-if="error" variant="error" title="Error">{{ error.message }}</AppAlert>

    <section class="stagger-2 relative overflow-hidden rounded-2xl border border-emerald-900/10 bg-white/95 p-5 shadow-sm sm:p-6">
      <div aria-hidden="true" class="candy-stripe absolute inset-x-0 top-0 h-1.5" />
      <h2 class="mb-4 text-sm font-semibold text-slate-900">Datos de la familia</h2>
      <form @submit.prevent="onUpdate" class="grid items-end gap-3 sm:grid-cols-3">
        <AppField label="Nombre" name="name" v-model="editName" required :error="editErrors.errorFor('name')" />
        <AppField label="Descripción" name="description" v-model="editDescription" placeholder="Opcional" :error="editErrors.errorFor('description')" />
        <div>
          <AppButton type="submit" :loading="saving">Guardar cambios</AppButton>
        </div>
        <AppAlert v-if="editError" class="col-span-full" variant="error">{{ editError }}</AppAlert>
      </form>
    </section>

    <section class="stagger-3 relative overflow-hidden rounded-2xl border border-emerald-900/10 bg-white/95 shadow-sm">
      <div aria-hidden="true" class="h-1 w-full bg-gradient-to-r from-emerald-600 to-emerald-400" />
      <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <h2 class="text-sm font-semibold text-slate-900">Miembros de la familia</h2>
        <span class="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-600/15">
          {{ family.members.length }}
        </span>
      </div>

      <div v-if="family.members.length === 0" class="p-5">
        <EmptyState title="Sin miembros" description="Todavía no hay participantes asignados a esta familia." />
      </div>

      <template v-else>
        <div class="hidden overflow-x-auto sm:block">
          <table class="w-full border-collapse text-left text-sm">
            <caption class="sr-only">Miembros de la familia</caption>
            <thead>
              <tr class="border-b border-slate-200 bg-slate-50/70">
                <th scope="col" class="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Usuario</th>
                <th scope="col" class="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Nombre</th>
                <th scope="col" class="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Estado</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="member in family.members" :key="member.id" class="transition-colors hover:bg-emerald-50/30">
                <td class="px-5 py-3.5 font-medium text-slate-900">{{ member.username }}</td>
                <td class="px-5 py-3.5 text-slate-500">{{ member.displayName || '—' }}</td>
                <td class="px-5 py-3.5">
                  <span
                    class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                    :class="
                      member.status === 'active'
                        ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/15'
                        : 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/15'
                    "
                  >
                    {{ member.status === 'active' ? 'Activo' : 'Deshabilitado' }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <ul class="divide-y divide-slate-100 sm:hidden">
          <li v-for="member in family.members" :key="member.id" class="space-y-1.5 p-4">
            <div class="flex items-center justify-between gap-3">
              <p class="font-semibold text-slate-900">{{ member.username }}</p>
              <span
                class="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                :class="
                  member.status === 'active'
                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/15'
                    : 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/15'
                "
              >
                {{ member.status === 'active' ? 'Activo' : 'Deshabilitado' }}
              </span>
            </div>
            <p class="text-xs text-slate-500">{{ member.displayName || 'Sin nombre' }}</p>
          </li>
        </ul>
      </template>
    </section>

    <section class="stagger-4 relative overflow-hidden rounded-2xl border border-red-900/10 bg-white/95 p-5 shadow-sm sm:p-6">
      <div aria-hidden="true" class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-red-700 via-red-500 to-amber-400" />
      <div class="mb-3 flex items-center justify-between">
        <h2 class="text-sm font-semibold text-slate-900">Acciones de administrador</h2>
      </div>
      <AppButton
        variant="danger"
        :loading="deleteLoading"
        @click="onDelete"
      >
        <Trash2 class="size-4" aria-hidden="true" />
        Eliminar familia
      </AppButton>
      <p class="mt-2 text-xs text-slate-500">
        Solo se puede eliminar si no tiene participantes ni aparece en el historial de ningún evento.
      </p>
    </section>
  </div>
  <LoadingSpinner v-else-if="!error" label="Cargando familia…" />
</template>
