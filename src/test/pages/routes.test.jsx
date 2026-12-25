import { screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { location, renderApp, waitReady } from '../utils'

// Каждая страница приложения: открывается, загружает данные и не падает
const ROUTES = [
  ['/', 'Главная'],
  ['/fbs', 'Заказы'],
  ['/dbs', 'Доставка'],
  ['/settings', 'Настройки'],
  ['/settings/system', null],
  ['/settings/warehouses', null],
  ['/settings/warehouses/new', null],
  ['/settings/warehouses/1', null],
  ['/settings/companies', null],
  ['/settings/companies/new', null],
  ['/settings/companies/1', null],
  ['/settings/boxes', null],
  ['/settings/boxes/1', null],
  ['/settings/services', null],
  ['/settings/products', null],
  ['/settings/label-template', null],
  ['/calendar', 'Календарь'],
  ['/profile', null],
  ['/notifications', null],
  ['/warehouse', null],
  ['/warehouse/acceptance', null],
  ['/clients', 'Клиенты'],
  ['/clients/new', null],
  ['/clients/messages', null],
  ['/clients/characteristics', null],
  ['/clients/categories', null],
  ['/clients/1', null],
  ['/clients/1/edit', null],
  ['/clients/1/products', null],
  ['/clients/1/products/new', null],
  ['/clients/1/integrations', null],
  ['/requests', null],
  ['/requests/warehouses', null],
  ['/requests/types', null],
  ['/requests/types/1/form', null],
  ['/requests/types/1/stages', null],
  ['/documents', null],
  ['/documents/1', null],
  ['/employees', null],
  ['/crm', null],
  ['/nonexistent-page', 'Страница не найдена'],
]

let errors
beforeEach(() => {
  errors = []
  vi.spyOn(console, 'error').mockImplementation((...a) => {
    const msg = a.map(String).join(' ')
    // предупреждение act() — особенность тестовой среды, не ошибка приложения
    if (!msg.includes('not wrapped in act')) errors.push(msg)
  })
})
afterEach(() => {
  // в консоли не должно быть ошибок React или запросов
  expect(errors).toEqual([])
})

describe('все страницы открываются', () => {
  it.each(ROUTES)('%s', async (route, heading) => {
    renderApp(route)
    // дождаться, пока уйдут заготовки загрузки
    await waitReady()
    expect(location.current.pathname).toBe(route)
    expect(screen.queryByText(/Маршрут .* не найден/)).toBeNull()
    expect(screen.queryByText('Что-то пошло не так')).toBeNull()
    const h1 = document.querySelector('h1')
    expect(h1).not.toBeNull()
    if (heading) expect(h1).toHaveTextContent(heading)
    // маркетплейсы убраны из интерфейса
    expect(document.body.textContent).not.toMatch(/Wildberries|OZON|Ozon|Uzum|маркетплейс|(^|[^А-Яа-яЁё])МП([^А-Яа-яЁё]|$)/i)
  })
})

describe('без входа', () => {
  it('любая страница ведёт на вход', async () => {
    renderApp('/clients', { authed: false })
    expect(await screen.findByRole('button', { name: 'Войти' })).toBeInTheDocument()
    expect(location.current.pathname).toBe('/login')
  })
})
