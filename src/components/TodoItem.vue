<script setup lang="ts">
import type { Todo } from '../domain/todo'
import { formatDateTime } from '../utils/datetime'
import PriorityBadge from './PriorityBadge.vue'

defineProps<{ todo: Todo }>()
defineEmits<{
  toggle: [id: string]
  edit: [id: string]
  delete: [id: string]
}>()
</script>

<template>
  <li class="task" :class="{ 'task--done': todo.done }">
    <div class="task__body">
      <label class="task__check">
        <input
          :id="`task-check-${todo.id}`"
          class="task__checkbox"
          type="checkbox"
          :checked="todo.done"
          :aria-labelledby="`task-title-${todo.id}`"
          :aria-describedby="`task-meta-${todo.id}`"
          @change="$emit('toggle', todo.id)"
        />
        <span :id="`task-title-${todo.id}`" class="task__title">{{
          todo.title
        }}</span>
      </label>

      <!-- Приоритет, даты и метки; читается скринридером как описание чекбокса -->
      <div :id="`task-meta-${todo.id}`" class="task__meta">
        <PriorityBadge :priority="todo.priority" />
        <span v-if="todo.startDate" class="task__date">
          Начало:
          <time :datetime="todo.startDate">{{
            formatDateTime(todo.startDate)
          }}</time>
        </span>
        <span v-if="todo.dueDate" class="task__date">
          Дедлайн:
          <time :datetime="todo.dueDate">{{
            formatDateTime(todo.dueDate)
          }}</time>
        </span>
        <template v-if="todo.tags.length">
          <span class="visually-hidden">Метки:</span>
          <span v-for="tag in todo.tags" :key="tag" class="tag">{{ tag }}</span>
        </template>
      </div>
    </div>

    <div class="task__actions">
      <button
        :id="`edit-${todo.id}`"
        class="btn btn--icon"
        type="button"
        aria-label="Редактировать"
        :aria-labelledby="`edit-${todo.id} task-title-${todo.id}`"
        @click="$emit('edit', todo.id)"
      >
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          aria-hidden="true"
          focusable="false"
        >
          <path
            d="M4 20h4L19 9l-4-4L4 16v4z"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linejoin="round"
          />
        </svg>
      </button>
      <button
        :id="`delete-${todo.id}`"
        class="btn btn--icon btn--danger-hover"
        type="button"
        aria-label="Удалить"
        :aria-labelledby="`delete-${todo.id} task-title-${todo.id}`"
        @click="$emit('delete', todo.id)"
      >
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          aria-hidden="true"
          focusable="false"
        >
          <path
            d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
    </div>
  </li>
</template>
