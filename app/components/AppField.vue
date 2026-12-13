<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    label: string
    name?: string
    type?: string
    autocomplete?: string
    placeholder?: string
    error?: string
    required?: boolean
    disabled?: boolean
    min?: string | number
    max?: string | number
    step?: string | number
    inputmode?: 'none' | 'text' | 'tel' | 'url' | 'email' | 'numeric' | 'decimal' | 'search'
  }>(),
  {
    name: undefined,
    type: 'text',
    autocomplete: undefined,
    placeholder: undefined,
    error: undefined,
    required: false,
    disabled: false,
    min: undefined,
    max: undefined,
    step: undefined,
    inputmode: undefined,
  },
)

const model = defineModel<string>({ default: '' })
const id = useId()
const errorId = computed(() => `${id}-error`)
</script>

<template>
  <div>
    <label :for="id" class="mb-1.5 block text-sm font-medium text-slate-700">{{ label }}</label>
    <input
      :id="id"
      v-model="model"
      :name="props.name"
      :type="props.type"
      :autocomplete="props.autocomplete"
      :placeholder="props.placeholder"
      :required="props.required"
      :disabled="props.disabled"
      :min="props.min"
      :max="props.max"
      :step="props.step"
      :inputmode="props.inputmode"
      :aria-invalid="props.error ? 'true' : undefined"
      :aria-describedby="props.error ? errorId : undefined"
      class="block w-full rounded-xl border border-slate-300/90 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200/70 disabled:bg-slate-50"
    />
    <p v-if="props.error" :id="errorId" class="mt-1.5 text-sm text-rose-600">{{ props.error }}</p>
  </div>
</template>
