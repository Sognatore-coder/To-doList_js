// Сценарии работы с задачами пользователя: проверить данные → применить правила → сохранить.

import {
  editTodo,
  newTodo,
  validateTodoDraft,
  withDone,
  type Todo,
  type TodoDraft,
  type TodoErrors
} from '../domain/todo'
import type { TodoRepository } from './TodoRepository'

/** Результат изменения: обновлённый список задач пользователя либо ошибки по полям */
export type TodoResult =
  { ok: true; todos: Todo[] } | { ok: false; errors: TodoErrors }

export interface TodoService {
  loadTodos(userId: string): Promise<Todo[]>
  createTodo(userId: string, draft: TodoDraft): Promise<TodoResult>
  updateTodo(userId: string, id: string, draft: TodoDraft): Promise<TodoResult>
  setTodoDone(userId: string, id: string, done: boolean): Promise<TodoResult>
  removeTodo(userId: string, id: string): Promise<TodoResult>
}

export interface TodoServiceOptions {
  /** Генератор идентификаторов; по умолчанию — время и случайная часть */
  createId?: () => string
}

const defaultCreateId = (): string =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 7)

const notFound: TodoResult = {
  ok: false,
  errors: { general: 'Задача не найдена' }
}

export function createTodoService(
  repository: TodoRepository,
  options: TodoServiceOptions = {}
): TodoService {
  const createId = options.createId ?? defaultCreateId

  async function save(userId: string, todos: Todo[]): Promise<TodoResult> {
    await repository.saveAll(userId, todos)
    return { ok: true, todos }
  }

  return {
    loadTodos(userId) {
      return repository.loadAll(userId)
    },

    async createTodo(userId, draft) {
      const validation = validateTodoDraft(draft)
      if (!validation.ok) return validation
      const todos = await repository.loadAll(userId)
      return save(userId, [
        newTodo(createId(), userId, validation.value),
        ...todos
      ])
    },

    async updateTodo(userId, id, draft) {
      const validation = validateTodoDraft(draft)
      if (!validation.ok) return validation
      const todos = await repository.loadAll(userId)
      if (!todos.some((todo) => todo.id === id)) return notFound
      return save(
        userId,
        todos.map((todo) =>
          todo.id === id ? editTodo(todo, validation.value) : todo
        )
      )
    },

    async setTodoDone(userId, id, done) {
      const todos = await repository.loadAll(userId)
      if (!todos.some((todo) => todo.id === id)) return notFound
      return save(
        userId,
        todos.map((todo) => (todo.id === id ? withDone(todo, done) : todo))
      )
    },

    async removeTodo(userId, id) {
      const todos = await repository.loadAll(userId)
      if (!todos.some((todo) => todo.id === id)) return notFound
      return save(
        userId,
        todos.filter((todo) => todo.id !== id)
      )
    }
  }
}
