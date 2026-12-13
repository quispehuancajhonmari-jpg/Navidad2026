<script setup lang="ts">
definePageMeta({ middleware: ['admin'] })
import { computed, nextTick, ref } from 'vue'
import { Plus } from '@lucide/vue'
import { useAdmin } from '../../../composables/useAdmin'
import { useFormErrors } from '../../../composables/useFormErrors'
import { adminUserProvisionSchema } from '../../../../shared/schemas/admin'

useHead({ title: 'Participantes' })

const { listUsers, listFamilies, updateUser, deleteUser } = useAdmin()
const usersData = await useAsyncData('admin-users', () => listUsers({ accountType: 'participant' }))
const users = computed(() => usersData.data.value?.participants ?? [])
const loading = usersData.pending.value
const error = usersData.error.value

const familiesData = await useAsyncData('admin-users-families', () => listFamilies())
const families = computed(() => familiesData.data.value?.families ?? [])

const formOpen = ref(false)
const submitting = ref(false)
const newUsername = ref('')
const newDisplayName = ref('')
const newPassword = ref('')
const newFamilyId = ref('')
const createError = ref('')

const createErrors = useFormErrors()
const editErrors = useFormErrors()

const editingId = ref<string | null>(null)
const editDisplayName = ref('')
const editStatus = ref('active')
const editFamilyId = ref('')
const editError = ref('')
const deleteLoading = ref<string | null>(null)

const editingUser = computed(
  () => users.value.find((user) => user.id === editingId.value) ?? null,
)

/**
 * Validación en cliente con el mismo esquema del servidor: evita el viaje de
 * ida y vuelta y muestra el motivo exacto bajo cada campo.
 */
function validateCreateForm(): boolean {
  createErrors.clear()
  const result = adminUserProvisionSchema.safeParse({
    username: newUsername.value,
    displayName: newDisplayName.value,
    accountType: 'participant',
    familyId: newFamilyId.value || undefined,
    password: newPassword.value,
  })
  if (!result.success) {
    createErrors.setIssues(
      result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    )
    createError.value = createErrors.summary.value
    return false
  }
  return true
}

async function onCreateParticipant() {
  createError.value = ''
  if (!validateCreateForm()) return
  submitting.value = true
  try {
    await $fetch<{ id: string }>('/api/admin/users', {
      method: 'POST',
      body: {
        username: newUsername.value,
        displayName: newDisplayName.value,
        accountType: 'participant',
        familyId: newFamilyId.value || undefined,
        password: newPassword.value,
      },
    })
    newUsername.value = ''
    newDisplayName.value = ''
    newPassword.value = ''
    newFamilyId.value = ''
    formOpen.value = false
    await usersData.refresh()
  } catch (e: any) {
    createError.value = createErrors.setError(e, 'No se pudo crear el participante')
  } finally {
    submitting.value = false
  }
}

async function startEdit(user: any) {
  editingId.value = user.id
  editDisplayName.value = user.displayName || ''
  editStatus.value = user.status
  editFamilyId.value = user.familyId || ''
  editError.value = ''
  editErrors.clear()
  await nextTick()
  document.getElementById('edit-participant')?.scrollIntoView({ block: 'start', behavior: 'smooth' })
}

async function onUpdate(user: any) {
  editError.value = ''
  editErrors.clear()
  try {
    await updateUser(user.id, {
      displayName: editDisplayName.value || undefined,
      status: editStatus.value,
      familyId: editFamilyId.value || null,
    })
    editingId.value = null
    await usersData.refresh()
  } catch (e: any) {
    editError.value = editErrors.setError(e, 'No se pudo actualizar el participante')
  }
}

async function onSubmitEdit() {
  const target = users.value.find((user) => user.id === editingId.value)
  if (target) await onUpdate(target)
}

async function onDelete(id: string, username: string) {
  if (!confirm(`¿Eliminar al participante "${username}"?\nNo debe tener inscripciones a eventos.`)) return
  deleteLoading.value = id
  try {
    await deleteUser(id)
    await usersData.refresh()
  } catch (e: any) {
    alert(
      (e as { data?: { message?: string } })?.data?.message ||
        (e as { statusMessage?: string })?.statusMessage ||
        'No se pudo eliminar el participante',
    )
  } finally {
    deleteLoading.value = null
  }
}
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      badge="Taller de Santa · Cuentas"
      title="Participantes"
      description="Los participantes se registran una vez y pueden inscribirse en varios eventos."
    >
      <template #actions>
        <AppButton variant="festive" @click="formOpen = !formOpen">
          <Plus class="size-4" aria-hidden="true" />
          {{ formOpen ? 'Cancelar' : 'Nuevo participante' }}
        </AppButton>
      </template>
    </PageHeader>

    <AppAlert v-if="error" variant="error" title="Error">{{ error.message }}</AppAlert>

    <section
      v-if="formOpen"
      class="stagger-2 relative overflow-hidden rounded-2xl border border-amber-300/45 bg-white/95 p-5 shadow-sm sm:p-6"
    >
      <div aria-hidden="true" class="candy-stripe absolute inset-x-0 top-0 h-1.5" />
      <h2 class="mb-4 text-sm font-semibold text-slate-900">Crear participante</h2>
      <form @submit.prevent="onCreateParticipant" class="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <AppField
          label="Usuario"
          name="username"
          v-model="newUsername"
          placeholder="seed.p01"
          required
          :error="createErrors.errorFor('username')"
        />
        <AppField
          label="Nombre"
          name="displayName"
          v-model="newDisplayName"
          placeholder="Participante Seed 01"
          required
          :error="createErrors.errorFor('displayName')"
        />
        <AppField
          label="Contraseña"
          name="password"
          type="password"
          v-model="newPassword"
          required
          :error="createErrors.errorFor('password')"
        />
        <AppSelect
          label="Familia"
          name="familyId"
          v-model="newFamilyId"
          placeholder="Selecciona una familia…"
          required
          :error="createErrors.errorFor('familyId')"
        >
          <option v-for="family in families" :key="family.id" :value="family.id">
            {{ family.name }}
          </option>
        </AppSelect>
        <p class="col-span-full text-xs text-slate-500">
          La familia es obligatoria: los participantes se asignan a una familia y comparten su contraseña.
          El usuario no admite espacios ni tildes, y la contraseña necesita al menos 8 caracteres.
        </p>
        <div class="col-span-full flex items-center gap-2 pt-1">
          <AppButton type="submit" :loading="submitting">Crear participante</AppButton>
          <AppButton type="button" variant="ghost" @click="formOpen = false">Cancelar</AppButton>
        </div>
        <AppAlert v-if="createError" class="col-span-full" variant="error" title="No se pudo crear el participante">
          {{ createError }}
        </AppAlert>
      </form>
    </section>

    <section
      v-if="editingId"
      id="edit-participant"
      class="stagger-2 relative scroll-mt-24 overflow-hidden rounded-2xl border border-amber-300/45 bg-white/95 p-5 shadow-sm sm:p-6"
    >
      <div aria-hidden="true" class="candy-stripe absolute inset-x-0 top-0 h-1.5" />
      <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-sm font-semibold text-slate-900">Editar participante</h2>
        <span class="text-xs text-slate-500">{{ editingUser?.username }}</span>
      </div>
      <form @submit.prevent="onSubmitEdit" class="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <AppField
          label="Nombre"
          name="displayName"
          v-model="editDisplayName"
          required
          :error="editErrors.errorFor('displayName')"
        />
        <AppSelect label="Estado" name="status" v-model="editStatus" :error="editErrors.errorFor('status')">
          <option value="active">Activo</option>
          <option value="disabled">Deshabilitado</option>
        </AppSelect>
        <AppSelect
          label="Familia"
          name="familyId"
          v-model="editFamilyId"
          placeholder="Sin familia"
          :error="editErrors.errorFor('familyId')"
        >
          <option v-for="family in families" :key="family.id" :value="family.id">
            {{ family.name }}
          </option>
        </AppSelect>
        <div class="flex items-center gap-2">
          <AppButton type="submit" size="sm">Guardar</AppButton>
          <AppButton type="button" variant="ghost" size="sm" @click="editingId = null">Cancelar</AppButton>
        </div>
        <AppAlert v-if="editError" class="col-span-full" variant="error">{{ editError }}</AppAlert>
      </form>
    </section>

    <section class="stagger-2 relative overflow-hidden rounded-2xl border border-emerald-900/10 bg-white/95 shadow-sm">
      <div aria-hidden="true" class="h-1 w-full bg-gradient-to-r from-red-700 to-red-500" />
      <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <h2 class="text-sm font-semibold text-slate-900">Listado de participantes</h2>
        <span class="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-800 ring-1 ring-red-600/15">
          {{ users.length }}
        </span>
      </div>

      <div v-if="users.length === 0" class="p-5">
        <EmptyState title="No hay participantes" description="Crea el primer participante desde el formulario de arriba." />
      </div>

      <div v-else>
        <div class="hidden overflow-x-auto sm:block">
          <table class="w-full border-collapse text-left text-sm">
            <caption class="sr-only">Listado de participantes</caption>
            <thead>
              <tr class="border-b border-slate-200 bg-slate-50/70">
                <th scope="col" class="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Usuario</th>
                <th scope="col" class="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Nombre</th>
                <th scope="col" class="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Familia</th>
                <th scope="col" class="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">Estado</th>
                <th scope="col" class="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">Acciones</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="user in users" :key="user.id" class="transition-colors hover:bg-emerald-50/30">
                <td class="px-5 py-3.5 font-medium text-slate-900">{{ user.username }}</td>
                <td class="px-5 py-3.5 text-slate-500">{{ user.displayName || '—' }}</td>
                <td class="px-5 py-3.5 text-slate-500">{{ user.familyName || 'Sin familia' }}</td>
                <td class="px-5 py-3.5 text-center">
                  <span
                    class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                    :class="
                      user.status === 'active'
                        ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/15'
                        : 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/15'
                    "
                  >
                    {{ user.status === 'active' ? 'Activo' : 'Deshabilitado' }}
                  </span>
                </td>
                <td class="whitespace-nowrap px-5 py-3.5 text-right">
                  <AppButton variant="ghost" size="sm" class="mr-1" @click="startEdit(user)">
                    Editar
                  </AppButton>
                  <AppButton variant="danger" size="sm" :loading="deleteLoading === user.id" @click="onDelete(user.id, user.username)">
                    Eliminar
                  </AppButton>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <ul class="divide-y divide-slate-100 sm:hidden">
          <li v-for="user in users" :key="user.id" class="space-y-3 p-4">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <p class="font-semibold text-slate-900">{{ user.username }}</p>
                <p class="mt-0.5 text-xs text-slate-500">{{ user.displayName || 'Sin nombre' }}</p>
                <p class="mt-0.5 text-xs text-slate-500">{{ user.familyName || 'Sin familia' }}</p>
              </div>
              <span
                class="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                :class="
                  user.status === 'active'
                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/15'
                    : 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/15'
                "
              >
                {{ user.status === 'active' ? 'Activo' : 'Deshabilitado' }}
              </span>
            </div>
            <div class="flex items-center justify-end gap-2">
              <AppButton variant="ghost" size="sm" @click="startEdit(user)">Editar</AppButton>
              <AppButton variant="danger" size="sm" :loading="deleteLoading === user.id" @click="onDelete(user.id, user.username)">
                Eliminar
              </AppButton>
            </div>
          </li>
        </ul>
      </div>
    </section>
  </div>
</template>
