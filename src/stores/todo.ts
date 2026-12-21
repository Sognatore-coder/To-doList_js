import { defineStore } from 'pinia'
import type { Todo, TodoDraft, TodoErrors } from '../domain/todo'
import { collectTags, selectTodos, type TodoView } from '../domain/todoRules'
import type { TodoResult } from '../application/todoService'
import { todoService } from '../setup/todo'
import { useUserStore } from './user'

interface TodoState {
  /** Задачи ТЕКУЩЕГО пользователя, загруженные через сценарии */
  todos: Todo[]
  /** Задачи загружены и их можно показывать */
  ready: boolean
  /** Сообщение об ошибке загрузки или сохранения (не относящейся к полям формы) */
  actionError: string
  view: TodoView
  query: string
  tag: string
  showDoneToday: boolean
  showDoneUpcoming: boolean
  /** «Сейчас» для вкладок «На сегодня» и «Грядущие»; обновляется, чтобы смена дня подхватывалась */
  nowMs: number
}

const SAVE_ERROR =
  'Не удалось сохранить изменения. Проверьте, что браузер разрешает хранить данные сайта.'

function defaultView(): Pick<
  TodoState,
  'view' | 'query' | 'tag' | 'showDoneToday' | 'showDoneUpcoming'
> {
  return {
    view: 'all',
    query: '',
    tag: '',
    showDoneToday: false,
    showDoneUpcoming: false
  }
}

// Pinia отвечает за состояние интерфейса и вызывает сценарии. Правила, проверки и хранение —
// в domain / application / infrastructure.
export const useTodoStore = defineStore('todo', {
  state: (): TodoState => ({
    todos: [],
    ready: false,
    actionError: '',
    nowMs: Date.now(),
    ...defaultView()
  }),

  getters: {
    visibleTodos(state): Todo[] {
      return selectTodos(state.todos, state, new Date(state.nowMs))
    },

    tagOptions(state): string[] {
      return collectTags(state.todos)
    },

    remaining(state): number {
      return state.todos.filter((todo) => !todo.done).length
    }
  },

  actions: {
    findTodo(id: string): Todo | null {
      return this.todos.find((todo) => todo.id === id) ?? null
    },

    refreshNow(): void {
      this.nowMs = Date.now()
    },

    /** Загружает задачи текущего пользователя; без пользователя очищает состояние */
    async load(): Promise<void> {
      const userId = useUserStore().currentUserId
      this.actionError = ''
      if (!userId) {
        this.todos = []
        this.ready = false
        return
      }
      this.ready = false
      try {
        const todos = await todoService.loadTodos(userId)
        if (useUserStore().currentUserId !== userId) return // пользователь успел смениться
        this.todos = todos
      } catch {
        this.todos = []
        this.actionError = 'Не удалось загрузить задачи.'
      }
      this.ready = true
      this.syncTag()
    },

    /** Сброс при выходе: чужие задачи не должны оставаться в памяти, фильтры — прежними */
    reset(): void {
      this.todos = []
      this.ready = false
      this.actionError = ''
      Object.assign(this, defaultView())
    },

    // Если выбранная метка исчезла (задачу удалили или переименовали метку) — снимаем фильтр
    syncTag(): void {
      const wanted = this.tag.toLowerCase()
      if (wanted && !this.tagOptions.some((t) => t.toLowerCase() === wanted)) {
        this.tag = ''
      }
    },

    /** Выполняет сценарий для текущего пользователя; возвращает ошибки полей или null при успехе */
    async execute(
      command: (userId: string) => Promise<TodoResult>
    ): Promise<TodoErrors | null> {
      const userId = useUserStore().currentUserId
      if (!userId)
        return { general: 'Войдите в аккаунт, чтобы работать с задачами.' }
      this.actionError = ''
      try {
        const result = await command(userId)
        if (!result.ok) {
          if (result.errors.general) this.actionError = result.errors.general
          return result.errors
        }
        if (useUserStore().currentUserId === userId) {
          this.todos = result.todos
          this.syncTag()
        }
        this.refreshNow()
        return null
      } catch {
        this.actionError = SAVE_ERROR
        return { general: SAVE_ERROR }
      }
    },

    createTodo(draft: TodoDraft): Promise<TodoErrors | null> {
      return this.execute((userId) => todoService.createTodo(userId, draft))
    },

    updateTodo(id: string, draft: TodoDraft): Promise<TodoErrors | null> {
      return this.execute((userId) => todoService.updateTodo(userId, id, draft))
    },

    async toggleTodo(id: string): Promise<TodoErrors | null> {
      const todo = this.findTodo(id)
      if (!todo) return { general: 'Задача не найдена' }
      return this.execute((userId) =>
        todoService.setTodoDone(userId, id, !todo.done)
      )
    },

    removeTodo(id: string): Promise<TodoErrors | null> {
      return this.execute((userId) => todoService.removeTodo(userId, id))
    }
  }
})
