import axios from 'axios'
import { mockAdapter } from './mock/adapter'
import { clearToken, getToken } from '@/lib/auth'

export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  timeout: 15000,
  ...(USE_MOCK ? { adapter: mockAdapter } : {}),
})

api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Возвращаем сразу data, ошибки приводим к одному виду { message, errors, status }
api.interceptors.response.use(
  (res) => res.data,
  (error) => {
    const status = error.response?.status
    // токен просрочен или отозван — выходим (кроме самой попытки входа)
    if (status === 401 && !error.config?.url?.includes('/auth/login')) clearToken()
    return Promise.reject({
      status,
      message: error.response?.data?.message || error.message || 'Ошибка сети',
      errors: error.response?.data?.errors || {},
    })
  },
)
