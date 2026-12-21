<script setup lang="ts">
const props = defineProps<{
  label: string
  name: string
  type?: string
  autocomplete?: string
  error?: string
  hint?: string
}>()
const model = defineModel<string>({ required: true })
const id = useId()
const describedBy = computed(() => (props.error ? `${id}-err` : props.hint ? `${id}-hint` : undefined))
</script>

<template>
  <div class="space-y-1.5">
    <label :for="id" class="block text-sm font-semibold">{{ label }}</label>
    <input
      :id="id"
      v-model="model"
      class="input"
      :name="name"
      :type="type ?? 'text'"
      :autocomplete="autocomplete"
      :aria-invalid="!!error"
      :aria-describedby="describedBy"
      required
    />
    <p v-if="error" :id="`${id}-err`" class="field-error" role="alert">{{ error }}</p>
    <p v-else-if="hint" :id="`${id}-hint`" class="text-sm text-moss">{{ hint }}</p>
  </div>
</template>
