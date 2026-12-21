<script setup lang="ts">
import type { Todo } from '../domain/todo'
import TodoItem from './TodoItem.vue'

defineProps<{
  todos: Todo[] // уже отобранные и отсортированные правилами домена
  emptyText: string // подсказка для пустого представления
}>()
defineEmits<{
  toggle: [id: string]
  edit: [id: string]
  delete: [id: string]
}>()
</script>

<template>
  <ul v-if="todos.length" class="task-list" role="list">
    <TodoItem
      v-for="todo in todos"
      :key="todo.id"
      :todo="todo"
      @toggle="$emit('toggle', $event)"
      @edit="$emit('edit', $event)"
      @delete="$emit('delete', $event)"
    />
  </ul>
  <!-- v-if: пустого <ul> в DOM быть не должно, вместо него — подсказка -->
  <p v-else class="empty">{{ emptyText }}</p>
</template>
