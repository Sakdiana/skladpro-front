// Хранение токена и оповещение приложения о выходе (например, после ответа 401)
const KEY = 'token'
export const AUTH_EVENT = 'skladpro:auth'

export const getToken = () => localStorage.getItem(KEY)
export const isAuthed = () => !!getToken()

export function setToken(token) {
  localStorage.setItem(KEY, token)
  window.dispatchEvent(new Event(AUTH_EVENT))
}

export function clearToken() {
  if (!getToken()) return
  localStorage.removeItem(KEY)
  window.dispatchEvent(new Event(AUTH_EVENT))
}
