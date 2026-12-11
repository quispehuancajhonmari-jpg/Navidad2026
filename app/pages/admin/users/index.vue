<script setup lang="ts">
definePageMeta({ middleware: ['admin'] })
import { computed, ref } from 'vue'
import { Plus } from '@lucide/vue'
import { useAdmin } from '../../../composables/useAdmin'

useHead({ title: 'Participantes' })

const { listUsers, updateUser, deleteUser } = useAdmin()
const usersData = await useAsyncData('admin-users', () => listUsers({ accountType: 'participant' }))
const users = computed(() => usersData.data.value?.participants ?? [])
const loading = usersData.pending.value
const error = usersData.error.value

const formOpen = ref(false)
const submitting = ref(false)
const newUsername = ref('')
const newDisplayName = ref('')
const newPassword = ref('')
const newFamilyId = ref('')
const createError = ref('')

const editingId = ref<string | null>(null)
const editDisplayName = ref('')
const editStatus = ref('active')
const editFamilyId = ref('')
const editError = ref('')
const deleteLoading = ref<string | null>(null)

async function onCreateParticipant() {
  createError.value = ''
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
    createError.value = e?.data?.message || e?.statusMessage || 'No se pudo crear el participante'
  } finally {
    submitting.value = false
  }
}

function startEdit(user: any) {
  editingId.value = user.id
  editDisplayName.value = user.displayName || ''
  editStatus.value = user.status
  editFamilyId.value = user.familyId || ''
  editError.value = ''
}

async function onUpdate(user: any) {
  editError.value = ''
  try {
    await updateUser(user.id, {
      displayName: editDisplayName.value || undefined,
      status: editStatus.value,
      familyId: editFamilyId.value || null,
    })
    editingId.value = null
    await usersData.refresh()
  } catch (e: any) {
    editError.value = e?.data?.message || e?.statusMessage || 'No se pudo actualizar el participante'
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
    alert(e?.data?.message || e?.statusMessage || 'No se pudo eliminar el participante')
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
        <AppField label="Usuario" name="username" v-model="newUsername" placeholder="seed.p01" required />
        <AppField label="Nombre" name="displayName" v-model="newDisplayName" placeholder="Participante Seed 01" required />
        <AppField label="Contraseña" name="password" type="password" v-model="newPassword" required />
        <AppField label="Familia (opcional)" name="familyId" v-model="newFamilyId" placeholder="UUID de familia" />
        <div class="col-span-full flex items-center gap-2 pt-1">
          <AppButton type="submit" :loading="submitting">Crear participante</AppButton>
          <AppButton type="button" variant="ghost" @click="formOpen = false">Cancelar</AppButton>
        </div>
        <AppAlert v-if="createError" class="col-span-full" variant="error">{{ createError }}</AppAlert>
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

      <div v-else class="overflow-x-auto">
        <table class="w-full border-collapse text-left text-sm">
          <thead>
            <tr class="border-b border-slate-200 bg-slate-50/70">
              <th class="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Usuario</th>
              <th class="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Nombre</th>
              <th class="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Familia</th>
              <th class="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">Estado</th>
              <th class="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">Acciones</th>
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

            <tr v-if="editingId" class="bg-amber-50/40">
              <td colspan="5" class="px-5 py-4">
                <form
                  @submit.prevent="onSubmitEdit"
                  class="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-5"
                >
                  <AppField label="Nombre" name="displayName" v-model="editDisplayName" required />
                  <AppField label="Estado" name="status" v-model="editStatus" />
                  <AppField label="Familia (UUID)" name="familyId" v-model="editFamilyId" placeholder="vacía = sin familia" />
                  <div class="flex items-center gap-2 lg:col-span-2">
                    <AppButton type="submit" size="sm">Guardar</AppButton>
                    <AppButton type="button" variant="ghost" size="sm" @click="editingId = null">Cancelar</AppButton>
                  </div>
                  <AppAlert v-if="editError" class="col-span-full" variant="error">{{ editError }}</AppAlert>
                </form>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
