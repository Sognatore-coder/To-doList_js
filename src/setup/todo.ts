// Единственное место, где выбирается хранилище задач и собирается сервис.
// Сценарии, Pinia и компоненты работают с контрактом TodoRepository и не знают об адаптере.

import type { TodoRepository } from '../application/TodoRepository'
import { createTodoService } from '../application/todoService'
import { createLocalStorageTodoRepository } from '../infrastructure/localStorageTodoRepository'
import { createMemoryTodoRepository } from '../infrastructure/memoryTodoRepository'

function createTodoRepository(): TodoRepository {
  // По умолчанию  — localStorage.
  // Для проверки без сохранения: VITE_TODO_STORAGE=memory npm run dev
  return import.meta.env.VITE_TODO_STORAGE === 'memory'
    ? createMemoryTodoRepository()
    : createLocalStorageTodoRepository()
}

export const todoService = createTodoService(createTodoRepository())
