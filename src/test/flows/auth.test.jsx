import { screen, waitFor } from '@testing-library/react'
import { dashboardApi } from '@/api'
import { describe, expect, it } from 'vitest'
import { getToken } from '@/lib/auth'
import { location, renderApp } from '../utils'

describe('вход и выход', () => {
  it('пустая форма показывает подсказки, запрос не уходит', async () => {
    const { user } = renderApp('/login', { authed: false })
    await user.click(await screen.findByRole('button', { name: 'Войти' }))
    expect(await screen.findAllByText(/Введите|Укажите/)).not.toHaveLength(0)
    expect(getToken()).toBeNull()
  })

  it('неверный пароль показывает ошибку', async () => {
    const { user } = renderApp('/login', { authed: false })
    await user.type(await screen.findByLabelText('Эл. почта'), 'admin@example.com')
    await user.type(screen.getByLabelText('Пароль'), 'wrong')
    await user.click(screen.getByRole('button', { name: 'Войти' }))
    expect(await screen.findAllByText('Неверная почта или пароль')).not.toHaveLength(0)
    expect(getToken()).toBeNull()
  })

  it('верный вход ведёт на запрошенную страницу, выход возвращает на вход', async () => {
    const { user } = renderApp('/clients', { authed: false })
    await user.type(await screen.findByLabelText('Эл. почта'), 'admin@example.com')
    await user.type(screen.getByLabelText('Пароль'), 'password')
    await user.click(screen.getByRole('button', { name: 'Войти' }))
    await waitFor(() => expect(location.current.pathname).toBe('/clients'))
    expect(getToken()).toMatch(/^mock-/)
    expect(await screen.findByRole('heading', { level: 1, name: 'Клиенты' })).toBeInTheDocument()

    await user.click(screen.getByTitle('Выйти'))
    await waitFor(() => expect(location.current.pathname).toBe('/login'))
    expect(getToken()).toBeNull()
  })

  it('глаз пароля: открыт — пароль виден, перечёркнут — скрыт', async () => {
    const { user } = renderApp('/login', { authed: false })
    const input = await screen.findByLabelText('Пароль')
    expect(input).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: 'Показать пароль' }))
    expect(input).toHaveAttribute('type', 'text')
    const hide = screen.getByRole('button', { name: 'Скрыть пароль' })
    expect(hide.querySelector('.lucide-eye')).not.toBeNull()
    await user.click(hide)
    expect(input).toHaveAttribute('type', 'password')
    expect(screen.getByRole('button', { name: 'Показать пароль' }).querySelector('.lucide-eye-off')).not.toBeNull()
  })

  it('вошедшего пользователя страница входа отправляет в приложение', async () => {
    renderApp('/login')
    await waitFor(() => expect(location.current.pathname).toBe('/'))
  })
})

describe('шапка', () => {
  it('обновление показывает заготовки и сообщение', async () => {
    const { user } = renderApp('/clients')
    await screen.findByRole('heading', { level: 1, name: 'Клиенты' })
    await user.click(screen.getByTitle('Обновить данные'))
    expect(screen.getByTitle('Обновить данные')).toBeDisabled()
    expect(document.querySelector('[aria-label="Загрузка страницы"]')).not.toBeNull()
    expect(await screen.findByText('Данные обновлены', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Клиенты' })).toBeVisible()
  })

  it('меню профиля без пункта «Подписка»', async () => {
    const { user } = renderApp('/')
    await user.click(await screen.findByRole('button', { name: /Иванов Алексей/ }))
    expect(screen.getByRole('link', { name: 'Профиль' })).toBeInTheDocument()
    expect(screen.queryByText('Подписка')).toBeNull()
  })

  it('счётчик «Заказы» в меню совпадает с новыми заказами или скрыт', async () => {
    renderApp('/fbs')
    await screen.findByRole('heading', { level: 1, name: 'Заказы' })
    expect(screen.queryByRole('button', { name: /Wildberries|OZON/ })).toBeNull() // переключатель маркетплейсов убран
    const count = (await dashboardApi.get()).fbs.totals.new
    expect(screen.getByText(/Новые:/).closest('div')).toHaveTextContent(`Новые: ${count}`)
    const link = screen.getAllByRole('link', { name: /Заказы/ })[0]
    if (count > 0) expect(link).toHaveTextContent(String(count))
    else expect(link.textContent.trim()).toBe('Заказы')
  })
})

describe('подсказка на странице входа', () => {
  it('показывает данные администратора и подставляет их в форму', async () => {
    const { user } = renderApp('/login', { authed: false })
    const hint = await screen.findByTestId('login-hint')
    expect(hint).toHaveTextContent('admin@example.com')
    await user.click(screen.getByRole('button', { name: 'Подставить данные' }))
    expect(screen.getByLabelText('Эл. почта')).toHaveValue('admin@example.com')
    expect(screen.getByLabelText('Пароль')).toHaveValue('password')
    await user.click(screen.getByRole('button', { name: 'Войти' }))
    await waitFor(() => expect(location.current.pathname).toBe('/'))
  })
})
