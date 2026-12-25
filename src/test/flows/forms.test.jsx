import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { location, renderApp } from '../utils'

let errors
beforeEach(() => {
  errors = []
  vi.spyOn(console, 'error').mockImplementation((...a) => {
    const msg = a.map(String).join(' ')
    // предупреждение act() — особенность тестовой среды, не ошибка приложения
    if (!msg.includes('not wrapped in act')) errors.push(msg)
  })
})
afterEach(() => expect(errors).toEqual([]))

const ready = () => waitFor(() => expect(document.querySelector('[aria-busy="true"]')).toBeNull(), { timeout: 5000 })

// Списки с кнопкой «Создать»/«Добавить»: окно или страница формы открывается,
// пустая форма не отправляется (показывает ошибки), ничего не падает
const LISTS = [
  '/settings/services', '/settings/products', '/settings/boxes', '/settings/warehouses', '/settings/companies',
  '/clients', '/clients/characteristics', '/clients/categories', '/clients/1/products',
  '/requests', '/requests/types', '/requests/warehouses', '/employees', '/crm', '/dbs', '/documents',
]

describe('кнопки создания и пустые формы', () => {
  it.each(LISTS)('%s', async (route) => {
    const { user } = renderApp(route)
    await ready()
    const btn = screen.queryAllByRole('button', { name: /^(Создать|Добавить|\+)/ })[0]
    if (!btn) return // на странице создание не предусмотрено
    await user.click(btn)
    await ready()
    const dlg = screen.queryByRole('dialog')
    const scope = dlg ? within(dlg) : screen
    const submit = scope.queryAllByRole('button', { name: /^(Сохранить|Создать|Добавить|Отправить)$/ }).at(-1)
    if (!submit) return
    const path = location.current.pathname
    await user.click(submit)
    await new Promise((r) => setTimeout(r, 50))
    // пустая форма: остаёмся на месте и не получаем технических ошибок
    expect(location.current.pathname).toBe(path)
    expect(screen.queryByText(/Маршрут .* не найден|undefined|NaN/)).toBeNull()
    if (dlg) {
      fireEvent.keyDown(document, { key: 'Escape' })
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    }
  })
})

// Страницы-формы: пустая отправка показывает ошибки и не уходит со страницы
const FORMS = ['/settings/warehouses/new', '/settings/companies/new', '/clients/new', '/clients/1/products/new']

describe('страницы-формы', () => {
  it.each(FORMS)('%s', async (route) => {
    const { user } = renderApp(route)
    await ready()
    const submit = screen.getAllByRole('button', { name: /^(Сохранить|Создать|Добавить)$/ }).at(-1)
    await user.click(submit)
    await new Promise((r) => setTimeout(r, 50))
    expect(location.current.pathname).toBe(route)
    expect(document.querySelectorAll('[aria-invalid="true"]').length + screen.queryAllByText(/обязательно|Введите|Укажите|Выберите|Заполните/).length).toBeGreaterThan(0)
  })
})

describe('редактирование существующих записей открывает заполненную форму', () => {
  it.each(['/settings/warehouses/1', '/settings/companies/1', '/clients/1/edit'])('%s', async (route) => {
    renderApp(route)
    await ready()
    const filled = [...document.querySelectorAll('input:not([type=checkbox]):not([type=search]), textarea')].filter((i) => i.value)
    expect(filled.length).toBeGreaterThan(0)
  })
})
