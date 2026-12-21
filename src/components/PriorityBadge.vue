<script setup lang="ts">
import type { Priority } from '../domain/todo'
import { PRIORITY_LABELS } from './priority'

defineProps<{ priority: Priority }>()
</script>

<template>
  <!-- Уровень передан и цветом (priority--N), и текстом: смысл понятен без различения цветов -->
  <span class="priority" :class="`priority--${priority}`"
    >Приоритет: {{ PRIORITY_LABELS[priority] }}</span
  >
</template>
