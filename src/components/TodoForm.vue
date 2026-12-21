<script setup lang="ts">
import { nextTick, reactive, ref, watch } from 'vue'
import type {
  Todo,
  TodoDraft,
  TodoErrorField,
  TodoErrors
} from '../domain/todo'
import { MAX_TITLE_LENGTH } from '../domain/todo'
import { isoToLocalInput, localInputToIso } from '../utils/datetime'
import { PRIORITY_OPTIONS } from './priority'

const props = defineProps<{
  /** Префикс id: полей может быть две формы (создание и редактирование) */
  prefix: string
  heading: string
  submitLabel: string
  /** Редактируемая задача; null — создание */
  initial: Todo | null
  /** Ошибки, которые вернул сценарий (проверка выполняется в нём, а не в форме) */
  errors: TodoErrors
}>()
const emit = defineEmits<{ submit: [draft: TodoDraft]; cancel: [] }>()

const form = reactive({
  title: props.initial?.title ?? '',
  startDate: isoToLocalInput(props.initial?.startDate ?? null),
  dueDate: isoToLocalInput(props.initial?.dueDate ?? null),
  priority: String(props.initial?.priority ?? 0),
  tags: (props.initial?.tags ?? []).join(', ')
})

const hasAdvancedValues =
  props.initial !== null &&
  (props.initial.startDate !== null ||
    props.initial.dueDate !== null ||
    props.initial.priority > 0 ||
    props.initial.tags.length > 0)

// Расширенная часть свёрнута, пока в ней нет значений или ошибок
const advancedOpen = ref(hasAdvancedValues)
const shown = ref<TodoErrors>({ ...props.errors })

const ADVANCED_FIELDS = ['startDate', 'dueDate', 'priority', 'tags'] as const
const FIELD_IDS: Record<Exclude<TodoErrorField, 'general'>, string> = {
  title: 'input',
  startDate: 'start',
  dueDate: 'due',
  priority: 'priority',
  tags: 'tags'
}
const FIELD_ORDER = ['title', ...ADVANCED_FIELDS] as const

// Побочный эффект: пришли новые ошибки — показываем их, раскрываем скрытую часть и фокусируем
// первое некорректное поле
watch(
  () => props.errors,
  async (errors) => {
    shown.value = { ...errors }
    if (ADVANCED_FIELDS.some((field) => errors[field]))
      advancedOpen.value = true
    await nextTick()
    const first = FIELD_ORDER.find((field) => errors[field])
    if (first) {
      document.getElementById(`${props.prefix}-${FIELD_IDS[first]}`)?.focus()
    }
  }
)

function clear(field: TodoErrorField): void {
  shown.value = { ...shown.value, [field]: undefined }
}

function onToggleDetails(event: Event): void {
  if (event.target instanceof HTMLDetailsElement) {
    advancedOpen.value = event.target.open
  }
}

// Строку «работа, дом» → массив; пустые метки и повторы уберёт домен
function parseTags(text: string): string[] {
  return text.split(/[,;]+/)
}

function onSubmit(): void {
  emit('submit', {
    title: form.title,
    startDate: localInputToIso(form.startDate),
    dueDate: localInputToIso(form.dueDate),
    priority: Number(form.priority),
    tags: parseTags(form.tags)
  })
}

// aria-describedby ссылается на сообщение только пока оно есть
const describedBy = (
  field: TodoErrorField,
  extra?: string
): string | undefined =>
  [extra, shown.value[field] && `${props.prefix}-${field}-error`]
    .filter(Boolean)
    .join(' ') || undefined
</script>

<template>
  <form class="modal__body" novalidate @submit.prevent="onSubmit">
    <h2 :id="`${prefix}-title`" class="modal__title">{{ heading }}</h2>

    <div class="field">
      <label class="field__label" :for="`${prefix}-input`"
        >Название задачи</label
      >
      <input
        :id="`${prefix}-input`"
        v-model="form.title"
        class="field__input"
        type="text"
        :maxlength="MAX_TITLE_LENGTH"
        autocomplete="off"
        placeholder="Например, купить молоко"
        autofocus
        :aria-invalid="shown.title ? 'true' : undefined"
        :aria-describedby="describedBy('title')"
        @input="clear('title')"
      />
      <p
        v-if="shown.title"
        :id="`${prefix}-title-error`"
        class="field__error"
        role="alert"
      >
        {{ shown.title }}
      </p>
    </div>

    <details class="disclosure" :open="advancedOpen" @toggle="onToggleDetails">
      <summary class="disclosure__summary">
        Дополнительно: даты, приоритет, метки
      </summary>

      <div class="disclosure__body">
        <div class="form-grid">
          <div class="field">
            <label class="field__label" :for="`${prefix}-start`">Начало</label>
            <input
              :id="`${prefix}-start`"
              v-model="form.startDate"
              class="field__input"
              type="datetime-local"
              :aria-invalid="shown.startDate ? 'true' : undefined"
              :aria-describedby="describedBy('startDate')"
              @input="clear('startDate')"
            />
            <p
              v-if="shown.startDate"
              :id="`${prefix}-startDate-error`"
              class="field__error"
              role="alert"
            >
              {{ shown.startDate }}
            </p>
          </div>

          <div class="field">
            <label class="field__label" :for="`${prefix}-due`">Дедлайн</label>
            <input
              :id="`${prefix}-due`"
              v-model="form.dueDate"
              class="field__input"
              type="datetime-local"
              :aria-invalid="shown.dueDate ? 'true' : undefined"
              :aria-describedby="describedBy('dueDate')"
              @input="clear('dueDate')"
            />
            <p
              v-if="shown.dueDate"
              :id="`${prefix}-dueDate-error`"
              class="field__error"
              role="alert"
            >
              {{ shown.dueDate }}
            </p>
          </div>
        </div>

        <div class="field">
          <label class="field__label" :for="`${prefix}-priority`"
            >Приоритет</label
          >
          <select
            :id="`${prefix}-priority`"
            v-model="form.priority"
            class="field__input"
            :aria-invalid="shown.priority ? 'true' : undefined"
            :aria-describedby="describedBy('priority')"
            @change="clear('priority')"
          >
            <option
              v-for="option in PRIORITY_OPTIONS"
              :key="option.value"
              :value="String(option.value)"
            >
              {{ option.label }}
            </option>
          </select>
          <p
            v-if="shown.priority"
            :id="`${prefix}-priority-error`"
            class="field__error"
            role="alert"
          >
            {{ shown.priority }}
          </p>
        </div>

        <div class="field">
          <label class="field__label" :for="`${prefix}-tags`">Метки</label>
          <input
            :id="`${prefix}-tags`"
            v-model="form.tags"
            class="field__input"
            type="text"
            autocomplete="off"
            placeholder="работа, дом"
            :aria-invalid="shown.tags ? 'true' : undefined"
            :aria-describedby="describedBy('tags', `${prefix}-tags-hint`)"
            @input="clear('tags')"
          />
          <p :id="`${prefix}-tags-hint`" class="field__hint">
            Несколько меток — через запятую.
          </p>
          <p
            v-if="shown.tags"
            :id="`${prefix}-tags-error`"
            class="field__error"
            role="alert"
          >
            {{ shown.tags }}
          </p>
        </div>
      </div>
    </details>

    <p v-if="shown.general" class="field__error" role="alert">
      {{ shown.general }}
    </p>

    <div class="modal__actions">
      <button class="btn btn--ghost" type="button" @click="emit('cancel')">
        Отмена
      </button>
      <button class="btn btn--primary" type="submit">{{ submitLabel }}</button>
    </div>
  </form>
</template>
