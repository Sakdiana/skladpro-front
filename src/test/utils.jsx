import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import App from '@/App'
import { ToastProvider } from '@/components/ui/Toast'
import { setToken } from '@/lib/auth'

export function makeClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity }, mutations: { retry: false } } })
}

/** Текущий адрес страницы — для проверок переходов */
export const location = { current: null }
function LocationSpy() {
  location.current = useLocation()
  return null
}

/** Всё приложение по адресу route; по умолчанию пользователь уже вошёл */
export function renderApp(route = '/', { authed = true } = {}) {
  if (authed) setToken('test-token')
  const client = makeClient()
  const user = userEvent.setup()
  const utils = render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[route]}>
        <ToastProvider>
          <App />
          <LocationSpy />
        </ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return { ...utils, user, client }
}

/** Один компонент с провайдерами (роутер, запросы, уведомления) */
export function renderWithProviders(ui, { route = '/' } = {}) {
  const client = makeClient()
  const user = userEvent.setup()
  const utils = render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[route]}>
        <ToastProvider>{ui}<LocationSpy /></ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return { ...utils, user, client }
}

/** Дождаться конца загрузки: нет заготовок страницы и строк таблицы */
export async function waitReady() {
  const { waitFor } = await import('@testing-library/react')
  await waitFor(() => {
    if (document.querySelector('[aria-busy="true"], .skeleton')) throw new Error('ещё загружается')
  }, { timeout: 5000 })
}
