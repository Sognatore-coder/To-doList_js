<script setup lang="ts">
defineProps<{
  modelValue: string
  /** Метки задач текущего пользователя */
  tags: string[]
}>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

function onChange(event: Event): void {
  if (event.target instanceof HTMLSelectElement) {
    emit('update:modelValue', event.target.value)
  }
}
</script>

<template>
  <div class="field tag-filter">
    <label class="field__label" for="tag-filter">Метка</label>
    <select
      id="tag-filter"
      class="field__input"
      :value="modelValue"
      :disabled="tags.length === 0"
      @change="onChange"
    >
      <!-- Пустое значение снимает ограничение по метке -->
      <option value="">Все метки</option>
      <option v-for="tag in tags" :key="tag" :value="tag">{{ tag }}</option>
    </select>
  </div>
</template>
