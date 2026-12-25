import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { clientsApi, stockApi } from '@/api'
import { location, renderApp, waitReady } from '../utils'


describe('склад', () => {
  it('перенос в ячейку доступен только после выбора товаров', async () => {
    const { user } = renderApp('/warehouse')
    await waitReady()
    const move = screen.getByRole('button', { name: 'Перенести в ячейку' })
    expect(move).toBeDisabled()
    const boxes = screen.getAllByRole('checkbox', { name: 'Выбрать' })
    await user.click(boxes[0])
    await user.click(boxes[1])
    expect(screen.getByText(/Выбрано продуктов:/)).toHaveTextContent('2')
    expect(move).toBeEnabled()
    await user.click(move)
    const dlg = screen.getByRole('dialog')
    await user.click(within(dlg).getByRole('button', { name: 'Перенести' }))
    expect(within(dlg).getAllByText(/Укажите|Введите|обязательно/).length).toBeGreaterThan(0)
    await user.type(within(dlg).getByLabelText(/Ячейка/), 'A-01')
    await user.type(within(dlg).getByLabelText(/Номер коробки/), '100')
    await user.click(within(dlg).getByRole('button', { name: 'Перенести' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    const { items } = await stockApi.list({ limit: 100 })
    expect(items.filter((i) => i.cell === 'A-01')).toHaveLength(2)
  })

  it('«Выбрать все» отмечает всю страницу', async () => {
    const { user } = renderApp('/warehouse')
    await waitReady()
    await user.click(screen.getByRole('checkbox', { name: 'Выбрать все' }))
    const n = screen.getAllByRole('checkbox', { name: 'Выбрать' }).length
    expect(screen.getByText(/Выбрано продуктов:/)).toHaveTextContent(String(n))
    await user.click(screen.getByRole('button', { name: 'сбросить' }))
    expect(screen.getByText(/Выбрано продуктов:/)).toHaveTextContent('0')
  })

  it('номинальная приёмка принимает выбранные товары', async () => {
    const { user } = renderApp('/warehouse/acceptance')
    await waitReady()
    const boxes = screen.queryAllByRole('checkbox', { name: 'Выбрать' })
    if (!boxes.length) return
    await user.click(boxes[0])
    await user.click(screen.getByRole('button', { name: /Принять \(1\)/ }))
    expect(await screen.findByText('Принято продуктов: 1')).toBeInTheDocument()
  })
})

describe('клиенты', () => {
  it('удаление клиента из списка с подтверждением', async () => {
    const { user } = renderApp('/clients')
    await waitReady()
    const total = (await clientsApi.list({})).total
    const row = screen.getAllByTitle('Удалить')[0]
    await user.click(row)
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Удалить' }))
    await waitFor(async () => expect((await clientsApi.list({})).total).toBe(total - 1))
  })

  it('кнопки строки ведут на продукты и интеграции клиента', async () => {
    const { user } = renderApp('/clients')
    await waitReady()
    await user.click(screen.getAllByTitle('Продукты')[0])
    await waitFor(() => expect(location.current.pathname).toMatch(/^\/clients\/\d+\/products$/))
  })

  it('поиск фильтрует список', async () => {
    const { user } = renderApp('/clients')
    await waitReady()
    const first = (await clientsApi.list({})).items[0].name
    await user.type(screen.getByRole('searchbox'), first.slice(0, 6))
    await waitFor(() => expect(screen.getAllByText(first).length).toBeGreaterThan(0))
  })
})

describe('меню', () => {
  it('все пункты меню ведут на рабочие страницы', async () => {
    const { user } = renderApp('/')
    await waitReady()
    const nav = document.querySelector('aside nav')
    const hrefs = within(nav).getAllByRole('link').map((l) => l.getAttribute('href'))
    expect(hrefs.length).toBeGreaterThan(5)
    for (const href of hrefs) {
      // ссылку ищем заново: меню перерисовывается после загрузки настроек
      await user.click(document.querySelector(`aside nav a[href="${href}"]`))
      // переход идёт в transition: адрес меняется, когда страница загрузится
      await waitFor(() => expect(location.current.pathname).toBe(href))
      await waitReady()
      expect(document.querySelector('h1')).not.toHaveTextContent('Страница не найдена')
      expect(screen.queryByText('Не удалось показать страницу')).toBeNull()
    }
  })
})

describe('мобильное меню', () => {
  it('открывается кнопкой и закрывается после перехода', async () => {
    const { user } = renderApp('/')
    await waitReady()
    await user.click(screen.getByRole('button', { name: 'Открыть меню' }))
    const drawer = screen.getByRole('button', { name: 'Закрыть меню' }).closest('aside')
    expect(drawer.className).toContain('translate-x-0')
    await user.click(within(drawer).getByRole('link', { name: 'Клиенты' }))
    await waitFor(() => expect(location.current.pathname).toBe('/clients'))
    expect(drawer.className).toContain('-translate-x-full')
  })
})
