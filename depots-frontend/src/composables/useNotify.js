import { reactive } from 'vue'

const state = reactive({ items: [] })
let nextId = 1

const ERROR_WORDS = /(fail|error|could not|cannot|unable|invalid|denied|not found|expired|blocked|missing)/i
const WARNING_WORDS = /(please|required|must|already)/i

const DURATIONS = { success: 5000, info: 5000, warning: 7000, error: 10000 }

const remove = (id) => {
  const index = state.items.findIndex((n) => n.id === id)
  if (index !== -1) state.items.splice(index, 1)
}

const push = (type, message, duration) => {
  if (!message) return

  // Replace an identical message instead of stacking it
  const existing = state.items.find((n) => n.type === type && n.message === message)
  if (existing) remove(existing.id)

  const id = nextId++
  state.items.push({ id, type, message: String(message) })

  // Keep at most 4 on screen
  while (state.items.length > 4) state.items.shift()

  const ms = duration ?? DURATIONS[type]
  if (ms > 0) setTimeout(() => remove(id), ms)
}

export function useNotify() {
  return {
    notifications: state.items,
    remove,
    success: (message, duration) => push('success', message, duration),
    error: (message, duration) => push('error', message, duration),
    warning: (message, duration) => push('warning', message, duration),
    info: (message, duration) => push('info', message, duration),
    // When no type is given, it is guessed from the wording
    show: (message, type) => {
      const guessed = ERROR_WORDS.test(message)
        ? 'error'
        : WARNING_WORDS.test(message)
          ? 'warning'
          : 'success'
      push(type || guessed, message)
    },
  }
}