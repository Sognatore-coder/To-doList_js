import {
  isPriority,
  normalizeTags,
  parseDateTime,
  type Todo
} from '../domain/todo'
import {
  assertOwnedBy,
  type TodoRepository
} from '../application/TodoRepository'
import { isRecord } from '../utils/guards'

/**
 * Ключ принадлежит только репозиторию: плагин Pinia задачи не сохраняет.
 */
export const TODOS_STORAGE_KEY = 'todo-app:todos'

export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

function readDate(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const date = parseDateTime(value)
  return date ? date.toISOString() : null
}

/**
 * Приводит сохранённую запись к Todo. Записи старого формата (id, userId, title, done)
 * получают значения по умолчанию для новых полей: без дат, приоритет 0, без меток.
 * Запись без id, userId или названия пропускается.
 */
export function parseStoredTodo(value: unknown): Todo | null {
  if (!isRecord(value)) return null
  const { id, userId, title, done, startDate, dueDate, priority, tags } = value
  if (
    typeof id !== 'string' ||
    typeof userId !== 'string' ||
    typeof title !== 'string'
  ) {
    return null
  }
  return {
    id,
    userId,
    title,
    done: Boolean(done),
    startDate: readDate(startDate),
    dueDate: readDate(dueDate),
    priority: isPriority(priority) ? priority : 0,
    tags: Array.isArray(tags)
      ? normalizeTags(
          tags.filter((tag): tag is string => typeof tag === 'string')
        )
      : []
  }
}

export function createLocalStorageTodoRepository(
  getStorage: () => StorageLike = () => localStorage
): TodoRepository {
  // Читает задачи ВСЕХ пользователей. Повреждённые данные и записи не ломают запуск:
  // они пропускаются, повторы (один и тот же пользователь и id) отбрасываются.
  function readAll(): Todo[] {
    let raw: string | null
    try {
      raw = getStorage().getItem(TODOS_STORAGE_KEY)
    } catch {
      return [] // хранилище недоступно (например, запрещено настройками браузера)
    }
    if (!raw) return []

    let data: unknown
    try {
      data = JSON.parse(raw)
    } catch {
      return [] // повреждённый JSON — начинаем с пустого списка
    }

    const list = Array.isArray(data) ? data : isRecord(data) ? data.todos : null
    if (!Array.isArray(list)) return []

    const seen = new Set<string>()
    const todos: Todo[] = []
    for (const item of list) {
      const todo = parseStoredTodo(item)
      if (!todo) continue
      const key = `${todo.userId}\u0000${todo.id}`
      if (seen.has(key)) continue
      seen.add(key)
      todos.push(todo)
    }
    return todos
  }

  return {
    async loadAll(userId) {
      return readAll().filter((todo) => todo.userId === userId)
    },

    async saveAll(userId, todos) {
      assertOwnedBy(userId, todos)
      const others = readAll().filter((todo) => todo.userId !== userId)
      getStorage().setItem(
        TODOS_STORAGE_KEY,
        JSON.stringify({ todos: [...others, ...todos] })
      )
    }
  }
}
