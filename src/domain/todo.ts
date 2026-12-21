export const MAX_TITLE_LENGTH = 120
export const MAX_TAG_LENGTH = 30

/** Приоритет: 0 — самый низкий, 3 — самый высокий */
export type Priority = 0 | 1 | 2 | 3

export const PRIORITIES: readonly Priority[] = [0, 1, 2, 3]

export interface Todo {
  id: string
  /** Владелец: задача видна и доступна только ему */
  userId: string
  title: string
  done: boolean
  /** Дата и время начала */
  startDate: string | null
  /** Дата и время окончания (дедлайн) */
  dueDate: string | null
  priority: Priority
  tags: string[]
}

/** Данные формы или вызова сценария: ещё не проверены, всё, кроме названия, необязательно */
export interface TodoDraft {
  title: string
  startDate?: string | null
  dueDate?: string | null
  priority?: number
  tags?: string[]
}

/** Проверенные и приведённые к единому виду изменяемые поля задачи */
export interface TodoFields {
  title: string
  startDate: string | null
  dueDate: string | null
  priority: Priority
  tags: string[]
}

export type TodoErrorField =
  'title' | 'startDate' | 'dueDate' | 'priority' | 'tags' | 'general'

/** Понятные пользователю сообщения об ошибках по полям */
export type TodoErrors = Partial<Record<TodoErrorField, string>>

export type TodoValidation =
  { ok: true; value: TodoFields } | { ok: false; errors: TodoErrors }

export function isPriority(value: unknown): value is Priority {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 3
  )
}

const ISO_DATE_TIME =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?(Z|[+-](\d{2}):(\d{2}))?$/

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

/**
 * Строгий разбор даты и времени в формате ISO 8601 (`2026-12-05T18:30`, с секундами,
 * с `Z` или смещением). Без часового пояса время считается местным.
 */
export function parseDateTime(value: string): Date | null {
  const match = ISO_DATE_TIME.exec(value.trim())
  if (!match) return null

  const num = (index: number): number => Number(match[index] ?? 0)
  const [year, month, day, hour, minute, second] = [1, 2, 3, 4, 5, 6].map(num)
  const offsetHour = num(8)
  const offsetMinute = num(9)

  if (month < 1 || month > 12) return null
  if (day < 1 || day > daysInMonth(year, month)) return null
  if (hour > 23 || minute > 59 || second > 59) return null
  if (offsetHour > 23 || offsetMinute > 59) return null

  const date = new Date(value.trim())
  return Number.isNaN(date.getTime()) ? null : date
}

/** Убирает лишние пробелы и пустые метки, объединяет повторы без учёта регистра */
export function normalizeTags(tags: readonly string[]): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const raw of tags) {
    const tag = raw.trim().replace(/\s+/g, ' ')
    const key = tag.toLowerCase()
    if (!tag || seen.has(key)) continue
    seen.add(key)
    result.push(tag)
  }
  return result
}

function readDate(
  value: unknown,
  message: string
): { date: Date | null; error?: string } {
  if (value === undefined || value === null || value === '') {
    return { date: null }
  }
  if (typeof value !== 'string') return { date: null, error: message }
  const date = parseDateTime(value)
  return date ? { date } : { date: null, error: message }
}

/**
 * Проверяет данные задачи и приводит их к единому виду.
 */
export function validateTodoDraft(draft: TodoDraft): TodoValidation {
  const errors: TodoErrors = {}

  const title = typeof draft.title === 'string' ? draft.title.trim() : ''
  if (!title) {
    errors.title = 'Введите название задачи'
  } else if (title.length > MAX_TITLE_LENGTH) {
    errors.title = `Название не длиннее ${MAX_TITLE_LENGTH} символов`
  }

  const start = readDate(draft.startDate, 'Некорректные дата и время начала')
  const due = readDate(draft.dueDate, 'Некорректные дата и время дедлайна')
  if (start.error) errors.startDate = start.error
  if (due.error) errors.dueDate = due.error
  if (start.date && due.date && due.date.getTime() < start.date.getTime()) {
    errors.dueDate = 'Дедлайн не может быть раньше начала'
  }

  const priority = draft.priority === undefined ? 0 : draft.priority
  if (!isPriority(priority)) {
    errors.priority = 'Приоритет — целое число от 0 до 3'
  }

  let tags: string[] = []
  if (draft.tags !== undefined) {
    if (
      !Array.isArray(draft.tags) ||
      draft.tags.some((tag) => typeof tag !== 'string')
    ) {
      errors.tags = 'Метки должны быть строками'
    } else {
      tags = normalizeTags(draft.tags)
      if (tags.some((tag) => tag.length > MAX_TAG_LENGTH)) {
        errors.tags = `Метка не длиннее ${MAX_TAG_LENGTH} символов`
      }
    }
  }

  if (Object.keys(errors).length > 0 || !isPriority(priority)) {
    return { ok: false, errors }
  }
  return {
    ok: true,
    value: {
      title,
      startDate: start.date ? start.date.toISOString() : null,
      dueDate: due.date ? due.date.toISOString() : null,
      priority,
      tags
    }
  }
}

// Операции над задачей возвращают новый объект и не меняют переданный

export function newTodo(id: string, userId: string, fields: TodoFields): Todo {
  return { id, userId, done: false, ...fields }
}

export function editTodo(todo: Todo, fields: TodoFields): Todo {
  return { ...todo, ...fields }
}

export function withDone(todo: Todo, done: boolean): Todo {
  return { ...todo, done }
}
