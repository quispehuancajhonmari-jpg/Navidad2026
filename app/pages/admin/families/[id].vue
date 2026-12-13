<script setup lang="ts">
definePageMeta({ middleware: ['admin'] })
import { computed, ref, watch } from 'vue'
import { Trash2, KeyRound, ShieldAlert } from '@lucide/vue'
import { useAdmin } from '../../../composables/useAdmin'
import { useConfirm } from '../../../composables/useConfirm'
import { useFormErrors } from '../../../composables/useFormErrors'
import { useToast } from '../../../composables/useToast'
import { apiErrorMessage } from '../../../../shared/utils/api-error'
import { useRoute } from '#app'

useHead({ title: 'Familia' })

const route = useRoute()
const familyId = route.params.id as string
const { getFamily, updateFamily, deleteFamily, resetFamilyPassword } = useAdmin()
const confirm = useConfirm()
const toast = useToast()

const familyData = await useAsyncData(`admin-family-${familyId}`, () => getFamily(familyId))
const family = computed(() => familyData.data.value)
const loading = computed(() => familyData.pending.value)
const loadError = computed(() => familyData.error.value)
const refreshing = ref(false)

const editing = ref(false)
const editName = ref(family.value?.name ?? '')
const editDescription = ref(family.value?.description ?? '')
const editError = ref('')
const editErrors = useFormErrors()
const saving = ref(false)
const deleteLoading = ref(false)

// Password reset
const resetPasswordOpen = ref(false)
const resetPasswordLoading = ref(false)
const newPassword = ref('')
const confirmPassword = ref('')
const resetPasswordErrors = useFormErrors()
const resetPasswordError = ref('')

// Si la recarga trae datos nuevos, el formulario se sincroniza salvo que el
// usuario esté editando en ese momento.
watch(family, (next) => {
  if (next && !editing.value) {
    editName.value = next.name
    editDescription.value = next.description ?? ''
  }
})

async function reloadFamily() {
  refreshing.value = true
  try {
    await familyData.refresh()
  } finally {
    refreshing.value = false
  }
}

async function onUpdate() {
  editError.value = ''
  editErrors.clear()
  saving.value = true
  try {
    await updateFamily(familyId, { name: editName.value, description: editDescription.value || null })
    editing.value = false
    toast.success('Familia actualizada.')
    await familyData.refresh()
  } catch (e: unknown) {
    editError.value = editErrors.setError(e, 'No se pudo actualizar la familia')
  } finally {
    saving.value = false
  }
}

async function onDelete() {
  const confirmed = await confirm.ask({
    title: 'Eliminar familia',
    message: `¿Eliminar la familia "${family.value?.name ?? ''}"?\nNo debe tener participantes ni historial de eventos.`,
    confirmLabel: 'Eliminar familia',
  })
  if (!confirmed) return

  deleteLoading.value = true
  try {
    await deleteFamily(familyId)
    toast.success('Familia eliminada.')
    await navigateTo('/admin/families')
  } catch (e: unknown) {
    toast.error(apiErrorMessage(e, 'No se pudo eliminar la familia'))
  } finally {
    deleteLoading.value = false
  }
}

function validateResetPassword(): boolean {
  resetPasswordErrors.clear()
  if (!newPassword.value) {
    resetPasswordErrors.setIssues([{ path: 'newPassword', message: 'La contraseña es obligatoria' }])
    return false
  }
  if (newPassword.value.length < 8) {
    resetPasswordErrors.setIssues([{ path: 'newPassword', message: 'La contraseña debe tener al menos 8 caracteres' }])
    return false
  }
  if (newPassword.value !== confirmPassword.value) {
    resetPasswordErrors.setIssues([{ path: 'confirmPassword', message: 'Las contraseñas no coinciden' }])
    return false
  }
  return true
}

async function onResetPassword() {
  if (!validateResetPassword()) return

  resetPasswordLoading.value = true
  resetPasswordError.value = ''
  try {
    await resetFamilyPassword(familyId, { familyId, newPassword: newPassword.value })
    toast.success('Contraseña familiar restablecida. Se han cerrado todas las sesiones de los miembros.')
    newPassword.value = ''
    confirmPassword.value = ''
    resetPasswordOpen.value = false
    await familyData.refresh()
  } catch (e: unknown) {
    resetPasswordError.value = apiErrorMessage(e, 'No se pudo restablecer la contraseña')
  } finally {
    resetPasswordLoading.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <!-- El error vive fuera del v-if de los datos: si la carga falla, la página no queda en blanco. -->
    <AppAlert v-if="loadError" variant="error" title="No se pudo cargar la familia">
      <p>{{ apiErrorMessage(loadError, 'No se pudo cargar la familia') }}</p>
      <AppButton
        class="mt-3"
        variant="secondary"
        size="sm"
        :loading="refreshing"
        @click="reloadFamily"
      >
        Reintentar
      </AppButton>
    </AppAlert>

    <div v-if="!loading && family" class="space-y-6">
      <PageHeader
      badge="Detalle de familia"
      title="Familia"
      :highlight="family.name"
      description="Gestión de datos y composición de la familia."
      back-to="/admin/families"
      back-label="Volver a familias"
    />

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
                  <StatusBadge kind="account" :value="member.status" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <ul class="divide-y divide-slate-100 sm:hidden">
          <li v-for="member in family.members" :key="member.id" class="space-y-1.5 p-4">
            <div class="flex items-center justify-between gap-3">
              <p class="font-semibold text-slate-900">{{ member.username }}</p>
              <StatusBadge kind="account" :value="member.status" />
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
      <div class="space-y-3">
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

        <div class="border-t border-slate-100 pt-4">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2.5">
              <span class="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-600/20">
                <KeyRound class="size-4" aria-hidden="true" />
              </span>
              <div>
                <p class="text-sm font-medium text-slate-900">Restablecer contraseña familiar</p>
                <p class="text-xs text-slate-500">Genera una nueva contraseña compartida e invalida sesiones activas.</p>
              </div>
            </div>
            <AppButton
              variant="secondary"
              @click="resetPasswordOpen = true"
              :disabled="resetPasswordLoading"
            >
              Restablecer
            </AppButton>
          </div>
        </div>
      </div>
    </section>

    <!-- Modal restablecer contraseña -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="resetPasswordOpen" class="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm" @click.self="resetPasswordOpen = false">
          <div class="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
            <div class="h-1.5 bg-gradient-to-r from-amber-500 to-red-500" aria-hidden="true" />
            <div class="p-6">
              <div class="flex items-center gap-3 mb-4">
                <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <KeyRound class="size-5" aria-hidden="true" />
                </span>
                <h3 class="text-lg font-semibold text-slate-900">Restablecer contraseña familiar</h3>
              </div>
              <p class="text-sm text-slate-600 mb-6">
                Se generará una nueva contraseña compartida para todos los miembros de la familia.
                Todas las sesiones activas se cerrarán y deberán volver a iniciar sesión con la nueva contraseña.
              </p>
              <form @submit.prevent="onResetPassword" class="space-y-4">
                <AppField
                  label="Nueva contraseña"
                  name="newPassword"
                  type="password"
                  v-model="newPassword"
                  required
                  autocomplete="new-password"
                  :error="resetPasswordErrors.errorFor('newPassword')"
                />
                <AppField
                  label="Confirmar contraseña"
                  name="confirmPassword"
                  type="password"
                  v-model="confirmPassword"
                  required
                  autocomplete="new-password"
                  :error="resetPasswordErrors.errorFor('confirmPassword')"
                />
                <AppAlert v-if="resetPasswordError" variant="error">{{ resetPasswordError }}</AppAlert>
                <div class="flex justify-end gap-2 pt-2">
                  <AppButton type="button" variant="ghost" @click="resetPasswordOpen = false" :disabled="resetPasswordLoading">
                    Cancelar
                  </AppButton>
                  <AppButton type="submit" variant="danger" :loading="resetPasswordLoading">
                    Restablecer contraseña
                  </AppButton>
                </div>
              </form>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    </div>
    <div v-else-if="!loadError">
      <LoadingSpinner label="Cargando familia…" />
    </div>
  </div>
</template>
