<script setup lang="ts">
import type { TodoDraft, TodoErrors } from '../domain/todo'
import BaseModal from './BaseModal.vue'
import TodoForm from './TodoForm.vue'

defineProps<{
  open: boolean
  errors: TodoErrors
}>()
const emit = defineEmits<{ close: []; submit: [draft: TodoDraft] }>()
</script>

<template>
  <BaseModal :open="open" labelledby="add-title" @close="emit('close')">
    <!-- Содержимое BaseModal создаётся при каждом открытии — форма всегда пустая -->
    <TodoForm
      prefix="add"
      heading="Новая задача"
      submit-label="Добавить"
      :initial="null"
      :errors="errors"
      @submit="emit('submit', $event)"
      @cancel="emit('close')"
    />
  </BaseModal>
</template>
