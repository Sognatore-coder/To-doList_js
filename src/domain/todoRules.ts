// Правила порядка и отбора задач. Чистые функции: список и объекты не изменяются,
// текущая дата передаётся аргументом (местное время пользователя).

import type { Todo } from './todo'

export type TodoView = 'search' | 'all' | 'today' | 'upcoming' | 'done'

export const TODO_VIEWS: readonly TodoView[] = [
  'search',
  'all',
  'today',
  'upcoming',
  'done'
]

export interface TodoSelection {
  view: TodoView
  /** Строка поиска по названию (вкладка «Поиск») */
  query: string
  /** Выбранная метка; пустая строка — без ограничения (вкладка «Поиск») */
  tag: string
  /** Показывать выполненные во вкладке «На сегодня» */
  showDoneToday: boolean
  /** Показывать выполненные во вкладке «Грядущие» */
  showDoneUpcoming: boolean
}

function toTime(iso: string | null): number | null {
  if (iso === null) return null
  const time = Date.parse(iso)
  return Number.isNaN(time) ? null : time
}

/**
 * Сравнение по возрастанию; отсутствующее значение считается «самым поздним»:
 * задачи без даты идут ПОСЛЕ задач с датой (при равных предыдущих критериях).
 */
function compareOptionalTime(a: number | null, b: number | null): number {
  if (a === b) return 0
  if (a === null) return 1
  if (b === null) return -1
  return a - b
}

/**
 * Порядок: невыполненные раньше выполненных; внутри группы — выше приоритет,
 * затем ближайший дедлайн, затем более раннее начало.
 */
export function compareTodos(a: Todo, b: Todo): number {
  if (a.done !== b.done) return a.done ? 1 : -1
  if (a.priority !== b.priority) return b.priority - a.priority
  return (
    compareOptionalTime(toTime(a.dueDate), toTime(b.dueDate)) ||
    compareOptionalTime(toTime(a.startDate), toTime(b.startDate))
  )
}

/** Новый отсортированный массив; сортировка стабильная, переданный список не меняется */
export function sortTodos(todos: readonly Todo[]): Todo[] {
  return [...todos].sort(compareTodos)
}

export function matchesQuery(todo: Todo, query: string): boolean {
  const q = query.trim().toLowerCase()
  return !q || todo.title.toLowerCase().includes(q)
}

/** Метки сравниваются без учёта регистра; пустая метка — «любая» */
export function hasTag(todo: Todo, tag: string): boolean {
  const wanted = tag.trim().toLowerCase()
  return !wanted || todo.tags.some((t) => t.toLowerCase() === wanted)
}

/** Уникальные метки задач (без учёта регистра, пишутся как при первой встрече), по алфавиту */
export function collectTags(todos: readonly Todo[]): string[] {
  const unique = new Map<string, string>()
  for (const todo of todos) {
    for (const tag of todo.tags) {
      const key = tag.toLowerCase()
      if (!unique.has(key)) unique.set(key, tag)
    }
  }
  return [...unique.values()].sort((a, b) => a.localeCompare(b, 'ru'))
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

/** Понедельник текущей недели, 00:00 по местному времени */
export function startOfWeek(now: Date): Date {
  const day = startOfDay(now)
  return addDays(day, -((day.getDay() + 6) % 7))
}

function dueWithin(todo: Todo, from: Date, to: Date): boolean {
  const due = toTime(todo.dueDate)
  return due !== null && due >= from.getTime() && due < to.getTime()
}

/** Дедлайн приходится на текущий календарный день. Дата начала не учитывается. */
export function isDueToday(todo: Todo, now: Date): boolean {
  const from = startOfDay(now)
  return dueWithin(todo, from, addDays(from, 1))
}

/** Дедлайн приходится на текущую неделю (пн–вс), включая уже прошедшие дни недели */
export function isDueThisWeek(todo: Todo, now: Date): boolean {
  const from = startOfWeek(now)
  return dueWithin(todo, from, addDays(from, 7))
}

/** Задачи для вкладки: отбор по правилам представления и единая сортировка */
export function selectTodos(
  todos: readonly Todo[],
  selection: TodoSelection,
  now: Date
): Todo[] {
  const selected = todos.filter((todo) => {
    switch (selection.view) {
      case 'search':
        return (
          !todo.done &&
          matchesQuery(todo, selection.query) &&
          hasTag(todo, selection.tag)
        )
      case 'all':
        return true
      case 'today':
        return isDueToday(todo, now) && (selection.showDoneToday || !todo.done)
      case 'upcoming':
        return (
          isDueThisWeek(todo, now) && (selection.showDoneUpcoming || !todo.done)
        )
      case 'done':
        return todo.done
    }
  })
  return sortTodos(selected)
}
