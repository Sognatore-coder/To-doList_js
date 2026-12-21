<script setup lang="ts">
import type { TodoView } from '../domain/todoRules'

defineProps<{ modelValue: TodoView }>()
const emit = defineEmits<{ 'update:modelValue': [value: TodoView] }>()

const tabs: { value: TodoView; label: string }[] = [
  { value: 'search', label: 'Поиск' },
  { value: 'all', label: 'Все' },
  { value: 'today', label: 'На сегодня' },
  { value: 'upcoming', label: 'Грядущие' },
  { value: 'done', label: 'Выполненные' }
]

// Шаблон «Вкладки» (ARIA APG): в Tab-порядке только выбранная вкладка, между вкладками —
// стрелки, Home и End; вкладка активируется сразу при фокусе
function onKeydown(event: KeyboardEvent, index: number): void {
  const last = tabs.length - 1
  let next: number | null = null
  if (event.key === 'ArrowRight') next = index === last ? 0 : index + 1
  else if (event.key === 'ArrowLeft') next = index === 0 ? last : index - 1
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = last
  if (next === null) return

  const tab = tabs[next]
  if (!tab) return
  event.preventDefault()
  emit('update:modelValue', tab.value)
  document.getElementById(`todo-tab-${tab.value}`)?.focus()
}
</script>

<template>
  <div class="tabs" role="tablist" aria-label="Представления списка задач">
    <button
      v-for="(tab, index) in tabs"
      :id="`todo-tab-${tab.value}`"
      :key="tab.value"
      class="tabs__tab"
      type="button"
      role="tab"
      aria-controls="todo-panel"
      :aria-selected="modelValue === tab.value"
      :tabindex="modelValue === tab.value ? 0 : -1"
      @click="emit('update:modelValue', tab.value)"
      @keydown="onKeydown($event, index)"
    >
      {{ tab.label }}
    </button>
  </div>
</template>
