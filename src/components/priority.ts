import { PRIORITIES, type Priority } from '../domain/todo'

// Каждый уровень приоритета обозначается и цветом и текстом
export const PRIORITY_LABELS: Record<Priority, string> = {
  0: 'Низкий',
  1: 'Средний',
  2: 'Высокий',
  3: 'Срочный'
}

export const PRIORITY_OPTIONS: { value: Priority; label: string }[] =
  PRIORITIES.map((value) => ({
    value,
    label: `${value} — ${PRIORITY_LABELS[value]}`
  }))
