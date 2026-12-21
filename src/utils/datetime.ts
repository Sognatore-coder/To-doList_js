// Преобразования между «человеческим» местным временем и хранимой строкой ISO 8601 (UTC).
// Относится к интерфейсу: домен хранит и сравнивает моменты времени, а показ и ввод — здесь.

const pad = (value: number): string => String(value).padStart(2, '0')

/** ISO-строка → значение для `<input type="datetime-local">` (местное время, без секунд) */
export function isoToLocalInput(iso: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  )
}

/**
 * Значение `<input type="datetime-local">` → ISO-строка в UTC. Пустое поле — null.
 * Нераспознанное значение возвращается как есть: сценарий отклонит его с понятной ошибкой.
 */
export function localInputToIso(value: string): string | null {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toISOString()
}

const formatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit'
})

/** Для показа в списке, по местному времени пользователя */
export function formatDateTime(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? iso : formatter.format(date)
}
