import { useSyncExternalStore } from 'react'

// Глобальный флаг «идёт обновление данных» (кнопка обновления в шапке)
let refreshing = false
const listeners = new Set()

export function setRefreshing(value) {
  refreshing = value
  listeners.forEach((l) => l())
}

export function useRefreshing() {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => refreshing,
  )
}
