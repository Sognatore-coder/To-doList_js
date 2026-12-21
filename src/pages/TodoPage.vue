<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import type { TodoDraft, TodoErrors } from '../domain/todo'
import type { TodoView } from '../domain/todoRules'
import { useUserStore } from '../stores/user'
import { useTodoStore } from '../stores/todo'
import { useAnnouncer } from '../composables/useAnnouncer'
import SearchBar from '../components/SearchBar.vue'
import TagFilter from '../components/TagFilter.vue'
import TodoTabs from '../components/TodoTabs.vue'
import TodoList from '../components/TodoList.vue'
import AddTodoModal from '../components/AddTodoModal.vue'
import EditTodoModal from '../components/EditTodoModal.vue'
import ConfirmDeleteModal from '../components/ConfirmDeleteModal.vue'

const store = useTodoStore()
// Страница показывает состояние стора и вызывает его действия; правила и хранение — в сценариях
const {
  todos,
  ready,
  actionError,
  view,
  query,
  tag,
  showDoneToday,
  showDoneUpcoming,
  visibleTodos,
  tagOptions,
  remaining
} = storeToRefs(store)
const { currentUser } = storeToRefs(useUserStore())
const { announce } = useAnnouncer()

// ---------- состояние интерфейса ----------
const addOpen = ref(false)
const addErrors = ref<TodoErrors>({})
const editingId = ref<string | null>(null)
const editErrors = ref<TodoErrors>({})
const deletingId = ref<string | null>(null)

const editingTodo = computed(() =>
  editingId.value ? store.findTodo(editingId.value) : null
)
const deletingTodo = computed(() =>
  deletingId.value ? store.findTodo(deletingId.value) : null
)

const EMPTY_TEXTS: Record<TodoView, string> = {
  search: 'Невыполненных задач, подходящих под запрос, нет.',
  all: 'Задач нет.',
  today: 'На сегодня задач с дедлайном нет.',
  upcoming: 'На этой неделе задач с дедлайном нет.',
  done: 'Выполненных задач пока нет.'
}

const emptyText = computed(() =>
  todos.value.length
    ? EMPTY_TEXTS[view.value]
    : 'Задач пока нет. Добавьте первую кнопкой выше.'
)

// Если элемента больше нет в текущей вкладке (задача ушла из представления) — фокус на панель.
async function focusById(id: string): Promise<void> {
  await nextTick()
  const target =
    document.getElementById(id) ?? document.getElementById('todo-panel')
  target?.focus()
}

// Побочные эффекты
watch(
  view,
  () => {
    store.refreshNow() // вкладки «сегодня» и «неделя» считаются от актуальной даты
    announce(`Показано задач: ${visibleTodos.value.length}`)
  },
  { flush: 'post' }
)
watch(tag, () => announce(`Показано задач: ${visibleTodos.value.length}`), {
  flush: 'post'
})

// Раз в полминуты обновляем «сейчас»: после полуночи и смены недели вкладки пересчитаются сами
let timer: number | undefined
onMounted(() => {
  store.refreshNow()
  timer = window.setInterval(() => store.refreshNow(), 30_000)
})
onBeforeUnmount(() => window.clearInterval(timer))

// ---------- обработчики ----------
function openAdd(): void {
  addErrors.value = {}
  addOpen.value = true
}

async function onAdd(draft: TodoDraft): Promise<void> {
  const errors = await store.createTodo(draft)
  if (errors) {
    addErrors.value = errors // форма покажет ошибки сценария
    return
  }
  addOpen.value = false // фокус вернётся на кнопку «Добавить задачу»
  announce(`Задача «${draft.title.trim()}» добавлена`)
}

async function onToggle(id: string): Promise<void> {
  const errors = await store.toggleTodo(id)
  if (errors) {
    announce(errors.general ?? 'Не удалось изменить задачу')
    return
  }
  const todo = store.findTodo(id)
  if (todo) announce(todo.done ? 'Задача выполнена' : 'Задача снова активна')
  focusById(`task-check-${id}`)
}

function openEdit(id: string): void {
  editErrors.value = {}
  editingId.value = id
}

async function onSaveEdit(draft: TodoDraft): Promise<void> {
  const id = editingId.value
  if (!id) return
  const errors = await store.updateTodo(id, draft)
  if (errors) {
    editErrors.value = errors
    return
  }
  announce('Задача обновлена')
  closeEdit(id)
}

function closeEdit(id: string | null = editingId.value): void {
  editingId.value = null
  if (id) focusById(`edit-${id}`)
}

async function onConfirmDelete(): Promise<void> {
  const id = deletingId.value
  deletingId.value = null
  if (!id) return
  const errors = await store.removeTodo(id)
  announce(
    errors ? (errors.general ?? 'Не удалось удалить задачу') : 'Задача удалена'
  )
  focusById('add-open')
}

function closeDelete(): void {
  const id = deletingId.value
  deletingId.value = null
  if (id && store.findTodo(id)) focusById(`delete-${id}`) // отмена — фокус обратно на кнопку
}
</script>

<template>
  <section class="todo">
    <h1>Мои задачи</h1>
    <p v-if="currentUser" class="todo__owner">
      Аккаунт: {{ currentUser.email }}
    </p>

    <!-- v-if: ошибка показывается, только если загрузка или сохранение не удались -->
    <p v-if="actionError" class="alert" role="alert">{{ actionError }}</p>

    <button
      id="add-open"
      class="btn btn--primary btn--add"
      type="button"
      aria-haspopup="dialog"
      @click="openAdd"
    >
      Добавить задачу
    </button>

    <TodoTabs v-model="view" />

    <div
      id="todo-panel"
      class="todo__panel"
      role="tabpanel"
      tabindex="0"
      :aria-labelledby="`todo-tab-${view}`"
    >
      <!-- Условия вкладок: «Поиск» — строка и метка; «На сегодня» и «Грядущие» — чекбокс показа выполненных -->
      <div v-if="view === 'search'" class="toolbar">
        <SearchBar v-model="query" />
        <TagFilter v-model="tag" :tags="tagOptions" />
      </div>
      <label v-else-if="view === 'today'" class="check">
        <input v-model="showDoneToday" class="check__input" type="checkbox" />
        <span>Показать выполненные</span>
      </label>
      <label v-else-if="view === 'upcoming'" class="check">
        <input
          v-model="showDoneUpcoming"
          class="check__input"
          type="checkbox"
        />
        <span>Показать выполненные</span>
      </label>

      <!-- v-if: счётчик не нужен, пока задач нет -->
      <p v-if="todos.length" class="counter">
        Осталось сделать: {{ remaining }} из {{ todos.length }}
      </p>

      <TodoList
        v-if="ready"
        :todos="visibleTodos"
        :empty-text="emptyText"
        @toggle="onToggle"
        @edit="openEdit"
        @delete="deletingId = $event"
      />
    </div>

    <AddTodoModal
      :open="addOpen"
      :errors="addErrors"
      @close="addOpen = false"
      @submit="onAdd"
    />
    <EditTodoModal
      :open="editingTodo !== null"
      :todo="editingTodo"
      :errors="editErrors"
      @close="closeEdit()"
      @save="onSaveEdit"
    />
    <ConfirmDeleteModal
      :open="deletingTodo !== null"
      :todo="deletingTodo"
      @close="closeDelete"
      @confirm="onConfirmDelete"
    />
  </section>
</template>
