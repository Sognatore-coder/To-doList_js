import type { Todo } from '../domain/todo'
import {
  assertOwnedBy,
  type TodoRepository
} from '../application/TodoRepository'

const copyTodo = (todo: Todo): Todo => ({ ...todo, tags: [...todo.tags] })

/**
 * Альтернативная реализация того же контракта: задачи лежат в переменной и исчезают после
 * перезагрузки страницы. Хранит списки по пользователям и отдаёт копии, поэтому
 * изменение полученного списка не меняет хранилище.
 */
export function createMemoryTodoRepository(
  initial: readonly Todo[] = []
): TodoRepository {
  const byUser = new Map<string, Todo[]>()
  for (const todo of initial) {
    byUser.set(todo.userId, [
      ...(byUser.get(todo.userId) ?? []),
      copyTodo(todo)
    ])
  }

  return {
    async loadAll(userId) {
      return (byUser.get(userId) ?? []).map(copyTodo)
    },

    async saveAll(userId, todos) {
      assertOwnedBy(userId, todos)
      byUser.set(userId, todos.map(copyTodo))
    }
  }
}
