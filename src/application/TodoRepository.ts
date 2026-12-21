import type { Todo } from '../domain/todo'

/**
 * Контракт хранилища задач — всё, что нужно сценариям.
 * Реализации (localStorage, память) подключаются снаружи и взаимозаменяемы.
 * Асинхронный контракт позволяет без изменения сценариев перейти на сетевое хранилище.
 */
export interface TodoRepository {
  /** Все задачи пользователя; если их нет — пустой список.*/
  loadAll(userId: string): Promise<Todo[]>

  /**
   * Заменяет весь список задач пользователя переданным.
   */
  saveAll(userId: string, todos: readonly Todo[]): Promise<void>
}

/** Общая проверка для всех реализаций: нельзя записать пользователю чужую задачу */
export function assertOwnedBy(userId: string, todos: readonly Todo[]): void {
  if (todos.some((todo) => todo.userId !== userId)) {
    throw new Error('Нельзя сохранить задачу другого пользователя')
  }
}
