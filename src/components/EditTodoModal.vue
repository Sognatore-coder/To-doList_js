<script setup lang="ts">
import type { Todo, TodoDraft, TodoErrors } from '../domain/todo'
import BaseModal from './BaseModal.vue'
import TodoForm from './TodoForm.vue'

defineProps<{
  open: boolean
  todo: Todo | null // редактируемая задача
  errors: TodoErrors
}>()
const emit = defineEmits<{ close: []; save: [draft: TodoDraft] }>()
</script>

<template>
  <BaseModal :open="open" labelledby="edit-title" @close="emit('close')">
    <!-- Форма заполняется копией полей задачи и не меняет список до «Сохранить» -->
    <TodoForm
      prefix="edit"
      heading="Редактировать задачу"
      submit-label="Сохранить"
      :initial="todo"
      :errors="errors"
      @submit="emit('save', $event)"
      @cancel="emit('close')"
    />
  </BaseModal>
</template>
