<script setup lang="ts">
import { watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useAnnouncer } from './composables/useAnnouncer'
import { useTodoStore } from './stores/todo'
import { useUserStore } from './stores/user'
import AppHeader from './components/AppHeader.vue'

const { status } = useAnnouncer()
const todoStore = useTodoStore()
const { currentUserId } = storeToRefs(useUserStore())

// Задачи загружаются через сценарии для каждого вошедшего пользователя: при запуске
// (сессия восстановлена), после входа и после смены аккаунта; для гостя состояние очищается
watch(currentUserId, () => todoStore.load(), { immediate: true })

function focusMain(): void {
  document.getElementById('main')?.focus()
}
</script>

<template>
  <a class="skip-link" href="#main" @click.prevent="focusMain"
    >Перейти к содержимому</a
  >

  <div class="container">
    <AppHeader />
    <main id="main" class="main" tabindex="-1">
      <RouterView />
    </main>
  </div>

  <p class="visually-hidden" role="status" aria-live="polite">{{ status }}</p>
</template>
