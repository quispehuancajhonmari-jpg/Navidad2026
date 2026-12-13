<script setup lang="ts">
definePageMeta({ middleware: ['admin'] })
import { computed, ref, watch } from 'vue'
import { Plus } from '@lucide/vue'
import { useAdmin } from '../../../composables/useAdmin'
import { useConfirm } from '../../../composables/useConfirm'
import { useFormErrors } from '../../../composables/useFormErrors'
import { useToast } from '../../../composables/useToast'
import { apiErrorMessage } from '../../../../shared/utils/api-error'
import AdminSearch from '../../../components/AdminSearch.vue'
import AdminSkeleton from '../../../components/AdminSkeleton.vue'

useHead({ title: 'Familias' })

const { listFamilies, createFamily, deleteFamily } = useAdmin()
const confirm = useConfirm()
const toast = useToast()
const familiesData = await useAsyncData('admin-families', listFamilies)
const families = computed(() => familiesData.data.value?.families ?? [])
const loading = computed(() => familiesData.pending.value)
const error = computed(() => familiesData.error.value)
const refreshing = ref(false)

const errorMessage = computed(() =>
  error.value ? apiErrorMessage(error.value, 'No se pudieron cargar las familias') : '',
)

async function reloadFamilies() {
  refreshing.value = true
  try {
    await familiesData.refresh()
  } finally {
    refreshing.value = false
  }
}

const searchQuery = ref('')

const filteredFamilies = computed(() => {
  if (!searchQuery.value) return families.value
  const q = searchQuery.value.toLowerCase().trim()
  return families.value.filter(
    (f) => f.name.toLowerCase().includes(q) || f.description?.toLowerCase().includes(q),
  )
})

const formOpen = ref(false)
const submitting = ref(false)
const newName = ref('')
const newDescription = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const createError = ref('')
const createErrors = useFormErrors()
const deleteLoading = ref<string | null>(null)

function validateCreateForm(): boolean {
  createErrors.clear()
  if (!newName.value.trim()) {
    createErrors.setIssues([{ path: 'name', message: 'El nombre es obligatorio' }])
    return false
  }
  if (!newPassword.value) {
    createErrors.setIssues([{ path: 'password', message: 'La contraseña es obligatoria' }])
    return false
  }
  if (newPassword.value.length < 8) {
    createErrors.setIssues([{ path: 'password', message: 'La contraseña debe tener al menos 8 caracteres' }])
    return false
  }
  if (newPassword.value !== confirmPassword.value) {
    createErrors.setIssues([{ path: 'confirmPassword', message: 'Las contraseñas no coinciden' }])
    return false
  }
  return true
}

async function onCreate() {
  createError.value = ''
  createErrors.clear()
  if (!validateCreateForm()) {
    submitting.value = false
    return
  }
  submitting.value = true
  try {
    await createFamily({
      name: newName.value,
      description: newDescription.value || null,
      password: newPassword.value,
      confirmPassword: confirmPassword.value,
    })
    newName.value = ''
    newDescription.value = ''
    newPassword.value = ''
    confirmPassword.value = ''
    formOpen.value = false
    toast.success('Familia creada.')
    await familiesData.refresh()
  } catch (e: unknown) {
    createError.value = createErrors.setError(e, 'No se pudo crear la familia')
  } finally {
    submitting.value = false
  }
}

async function onDelete(id: string, name: string) {
  const confirmed = await confirm.ask({
    title: 'Eliminar familia',
    message: `¿Eliminar la familia "${name}"?\nNo debe tener participantes ni historial de eventos.`,
    confirmLabel: 'Eliminar familia',
  })
  if (!confirmed) return

  deleteLoading.value = id
  try {
    await deleteFamily(id)
    toast.success('Familia eliminada.')
    await familiesData.refresh()
  } catch (e: unknown) {
    toast.error(apiErrorMessage(e, 'No se pudo eliminar la familia'))
  } finally {
    deleteLoading.value = null
  }
}
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      badge="Taller de Santa · Grupos"
      title="Familias"
      description="Las familias son entidades persistentes y se reutilizan entre eventos."
    >
      <template #actions>
        <AppButton variant="festive" @click="formOpen = !formOpen">
          <Plus class="size-4" aria-hidden="true" />
          {{ formOpen ? 'Cancelar' : 'Nueva familia' }}
        </AppButton>
      </template>
    </PageHeader>

    <AppAlert v-if="errorMessage" variant="error" title="No se pudieron cargar las familias">
      <p>{{ errorMessage }}</p>
      <AppButton
        class="mt-3"
        variant="secondary"
        size="sm"
        :loading="refreshing"
        @click="reloadFamilies"
      >
        Reintentar
      </AppButton>
    </AppAlert>

    <section
      v-if="formOpen"
      class="stagger-2 relative overflow-hidden rounded-2xl border border-amber-300/45 bg-white/95 p-5 shadow-sm sm:p-6"
    >
      <div aria-hidden="true" class="candy-stripe absolute inset-x-0 top-0 h-1.5" />
      <h2 class="mb-4 text-sm font-semibold text-slate-900">Crear familia</h2>
      <form @submit.prevent="onCreate" class="grid items-end gap-3 sm:grid-cols-4">
        <AppField label="Nombre" name="name" v-model="newName" placeholder="Ej. Familia Pérez" required :error="createErrors.errorFor('name')" />
        <AppField label="Descripción" name="description" v-model="newDescription" placeholder="Opcional" :error="createErrors.errorFor('description')" />
        <AppField label="Contraseña familiar" name="password" type="password" v-model="newPassword" required autocomplete="new-password" placeholder="Mínimo 8 caracteres" :error="createErrors.errorFor('password')" />
        <AppField label="Confirmar contraseña" name="confirmPassword" type="password" v-model="confirmPassword" required autocomplete="new-password" placeholder="Repetir contraseña" :error="createErrors.errorFor('confirmPassword')" />
        <p class="col-span-full text-xs text-slate-500">
          La contraseña se compartirá entre todos los miembros de la familia.
        </p>
        <div class="flex items-center gap-2 sm:col-span-2">
          <AppButton type="submit" :loading="submitting">Crear familia</AppButton>
          <AppButton type="button" variant="ghost" @click="formOpen = false">Cancelar</AppButton>
        </div>
        <AppAlert v-if="createError" class="col-span-full" variant="error">{{ createError }}</AppAlert>
      </form>
    </section>

    <section class="stagger-2 relative overflow-hidden rounded-2xl border border-emerald-900/10 bg-white/95 shadow-sm">
      <div aria-hidden="true" class="h-1 w-full bg-gradient-to-r from-emerald-600 to-emerald-400" />
      <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <div class="flex items-center gap-4">
          <h2 class="text-sm font-semibold text-slate-900">Listado de familias</h2>
          <AdminSearch v-model="searchQuery" placeholder="Buscar por nombre o descripción…" class="w-64" />
        </div>
        <span class="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-600/15">
          {{ filteredFamilies.length }}
        </span>
      </div>

      <AdminSkeleton v-if="loading" :rows="5" variant="table" />

      <div v-else-if="filteredFamilies.length === 0" class="p-5">
        <EmptyState
          title="No hay familias"
          :description="searchQuery ? 'No se encontraron familias con ese criterio.' : 'Crea la primera familia desde el formulario de arriba.'"
        />
      </div>

      <div v-else>
        <div class="hidden overflow-x-auto sm:block">
          <table class="w-full border-collapse text-left text-sm">
            <caption class="sr-only">Listado de familias</caption>
            <thead>
              <tr class="border-b border-slate-200 bg-slate-50/70">
                <th scope="col" class="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Nombre</th>
                <th scope="col" class="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Descripción</th>
                <th scope="col" class="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">Miembros</th>
                <th scope="col" class="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">Acciones</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="family in filteredFamilies" :key="family.id" class="transition-colors hover:bg-emerald-50/30">
                <td class="px-5 py-3.5 font-medium text-slate-900">{{ family.name }}</td>
                <td class="px-5 py-3.5 text-slate-500">{{ family.description || '—' }}</td>
                <td class="px-5 py-3.5 text-center">
                  <span class="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                    {{ family.memberCount }}
                  </span>
                </td>
                <td class="whitespace-nowrap px-5 py-3.5 text-right">
                  <NuxtLink
                    :to="`/admin/families/${family.id}`"
                    class="mr-3 text-sm font-semibold text-emerald-700 hover:text-emerald-900 hover:underline"
                  >
                    Abrir
                  </NuxtLink>
                  <AppButton
                    variant="danger"
                    size="sm"
                    :loading="deleteLoading === family.id"
                    @click="onDelete(family.id, family.name)"
                  >
                    Eliminar
                  </AppButton>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <ul class="divide-y divide-slate-100 sm:hidden">
          <li v-for="family in filteredFamilies" :key="family.id" class="space-y-3 p-4">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <p class="font-semibold text-slate-900">{{ family.name }}</p>
                <p class="mt-0.5 text-xs text-slate-500">{{ family.description || 'Sin descripción' }}</p>
              </div>
              <span class="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                {{ family.memberCount }}
              </span>
            </div>
            <div class="flex items-center justify-end gap-2">
              <NuxtLink
                :to="`/admin/families/${family.id}`"
                class="rounded-lg px-2.5 py-1.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 hover:text-emerald-900"
              >
                Abrir
              </NuxtLink>
              <AppButton
                variant="danger"
                size="sm"
                :loading="deleteLoading === family.id"
                @click="onDelete(family.id, family.name)"
              >
                Eliminar
              </AppButton>
            </div>
          </li>
        </ul>
      </div>
    </section>
  </div>
</template>
