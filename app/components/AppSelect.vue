<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    label: string
    name?: string
    error?: string
    required?: boolean
    disabled?: boolean
    placeholder?: string
  }>(),
  {
    name: undefined,
    error: undefined,
    required: false,
    disabled: false,
    placeholder: undefined,
  },
)

const model = defineModel<string>({ default: '' })
const id = useId()
const errorId = computed(() => `${id}-error`)
</script>

<template>
  <div>
    <label :for="id" class="mb-1.5 block text-sm font-medium text-slate-700">{{ label }}</label>
    <select
      :id="id"
      v-model="model"
      :name="props.name"
      :required="props.required"
      :disabled="props.disabled"
      :aria-invalid="props.error ? 'true' : undefined"
      :aria-describedby="props.error ? errorId : undefined"
      class="block w-full rounded-xl border border-slate-300/90 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200/70 disabled:bg-slate-50"
    >
      <option v-if="props.placeholder" value="">{{ props.placeholder }}</option>
      <slot />
    </select>
    <p v-if="props.error" :id="errorId" class="mt-1.5 text-sm text-rose-600">{{ props.error }}</p>
  </div>
</template>
