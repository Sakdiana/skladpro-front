import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { calendarApi, servicesApi } from '@/api'
import { renderApp } from '../utils'

const dialog = () => screen.getByRole('dialog')
// кнопка вида в легенде календаря (у неё есть aria-pressed)
const legend = (label) => screen.getAllByRole('button', { name: new RegExp(`^${label}`) }).find((b) => b.hasAttribute('aria-pressed'))

describe('услуги: создание, правка, удаление, поиск', () => {
  it('полный цикл', async () => {
    const { user } = renderApp('/settings/services')
    await screen.findByRole('heading', { level: 1, name: 'Номенклатура Услуг' })
    await waitFor(() => expect(document.querySelector('[aria-busy="true"]')).toBeNull())

    // создание с ошибками формы
    await user.click(screen.getByRole('button', { name: 'Создать' }))
    await user.click(within(dialog()).getByRole('button', { name: 'Сохранить' }))
    expect(within(dialog()).getByText('Введите вид услуги')).toBeInTheDocument()
    expect(within(dialog()).getByLabelText('Вид услуги')).toHaveAttribute('aria-invalid', 'true')

    await user.type(within(dialog()).getByLabelText('Вид услуги'), 'Тестовая упаковка')
    await user.type(within(dialog()).getByLabelText('Цена'), '99,5')
    await user.click(within(dialog()).getByRole('button', { name: 'Сохранить' }))
    expect(await screen.findByText('Услуга создана')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    // поиск находит новую услугу
    await user.type(screen.getByRole('searchbox'), 'Тестовая упак')
    const row = (await screen.findByText('Тестовая упаковка')).closest('.grid')
    expect(row).toHaveTextContent('99,50')

    // правка
    await user.click(within(row).getByTitle('Редактировать'))
    const name = within(dialog()).getByLabelText('Вид услуги')
    expect(name).toHaveValue('Тестовая упаковка')
    await user.clear(name)
    await user.type(name, 'Тестовая упаковка 2')
    await user.click(within(dialog()).getByRole('button', { name: 'Сохранить' }))
    expect(await screen.findByText('Услуга сохранена')).toBeInTheDocument()

    // удаление
    const row2 = (await screen.findByText('Тестовая упаковка 2')).closest('.grid')
    await user.click(within(row2).getByTitle('Удалить'))
    await user.click(within(dialog()).getByRole('button', { name: 'Удалить' }))
    expect(await screen.findByText('Услуга удалена')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText('Тестовая упаковка 2')).toBeNull())
    expect((await servicesApi.list({ search: 'Тестовая упаковка' })).total).toBe(0)
  })
})

describe('календарь', () => {
  it('создание записи кликом по дню, правка и удаление', async () => {
    const { user } = renderApp('/calendar')
    await screen.findByRole('heading', { level: 1, name: 'Календарь' })
    await user.click(screen.getByRole('button', { name: 'Добавить запись' }))
    const d = dialog()
    expect(within(d).getByRole('heading', { name: 'Новая запись' })).toBeInTheDocument()
    await user.click(within(d).getByRole('button', { name: 'Сохранить' }))
    expect(within(d).getByText('Укажите исполнителя')).toBeInTheDocument()

    await user.click(within(d).getByRole('button', { name: 'Приёмка' }))
    await user.type(within(d).getByLabelText(/Время/), '10:30')
    await user.type(within(d).getByLabelText(/Исполнитель/), 'Тест Тестов')
    await user.type(within(d).getByLabelText('Комментарий'), 'Приёмка 3 коробок')
    await user.click(within(d).getByRole('button', { name: 'Сохранить' }))
    expect(await screen.findByText('Запись добавлена')).toBeInTheDocument()

    const card = await screen.findByRole('button', { name: /Приёмка.*10:30.*Тест Тестов/ })
    expect(card).toHaveTextContent('Приёмка 3 коробок')
    expect(legend('Приёмка')).toHaveTextContent('Приёмка1') // счётчик в легенде

    await user.click(card)
    await user.click(within(dialog()).getByRole('button', { name: 'Доставка' }))
    await user.click(within(dialog()).getByRole('button', { name: 'Сохранить' }))
    expect(await screen.findByText('Запись обновлена')).toBeInTheDocument()
    const all = await calendarApi.events({})
    expect(all.find((e) => e.title === 'Тест Тестов')).toMatchObject({ type: 'delivery', time: '10:30' })

    await user.click(await screen.findByRole('button', { name: /Доставка.*Тест Тестов/ }))
    await user.click(within(dialog()).getByRole('button', { name: /Удалить/ }))
    await user.click(within(screen.getAllByRole('dialog').at(-1)).getByRole('button', { name: 'Удалить' }))
    expect(await screen.findByText('Запись удалена')).toBeInTheDocument()
  })

  it('кнопка «Сегодня» возвращает к текущей неделе из другой', async () => {
    const { user } = renderApp('/calendar')
    await screen.findByRole('heading', { level: 1, name: 'Календарь' })
    const today = () => screen.getByTitle('Перейти к сегодняшнему дню')
    const title = () => today().nextElementSibling.textContent
    const current = title()
    await user.click(screen.getByRole('button', { name: 'Вперёд' }))
    await user.click(screen.getByRole('button', { name: 'Вперёд' }))
    expect(title()).not.toBe(current)
    await user.click(today())
    expect(title()).toBe(current)
  })

  it('виды «Месяц» и «Список» и скрытие вида записей', async () => {
    const { user } = renderApp('/calendar')
    await screen.findByRole('heading', { level: 1, name: 'Календарь' })
    await user.click(screen.getByRole('button', { name: 'Месяц' }))
    expect(screen.getAllByText('пн').length).toBeGreaterThan(0)
    await user.click(screen.getByRole('button', { name: 'Список' }))
    expect(await screen.findByText('Сегодня', { selector: 'span' })).toBeInTheDocument()
    const smena = legend('Смена')
    await user.click(smena)
    expect(smena).toHaveAttribute('aria-pressed', 'false')
  })
})

describe('сотрудники', () => {
  it('создание с проверкой обязательных полей и удаление', async () => {
    const { user } = renderApp('/employees')
    await screen.findByRole('heading', { level: 1, name: 'Сотрудники' })
    await user.click(screen.getByRole('button', { name: 'Создать' }))
    await user.click(within(dialog()).getByRole('button', { name: 'Сохранить' }))
    expect(within(dialog()).getAllByText(/обязательно|Введите|Выберите|Укажите/).length).toBeGreaterThan(0)

    await user.type(within(dialog()).getByLabelText(/Имя/), 'Тимур')
    await user.type(within(dialog()).getByLabelText(/Фамилия/), 'Тестов')
    await user.type(within(dialog()).getByLabelText(/Телефон/), '79991112233')
    const [role, dep] = within(dialog()).getAllByRole('combobox')
    await user.selectOptions(role, role.options[1].value)
    await user.selectOptions(dep, dep.options[1].value)
    await user.type(within(dialog()).getByLabelText(/Пароль для входа/), 'secret123')
    await user.click(within(dialog()).getByRole('button', { name: 'Сохранить' }))
    const row = (await screen.findByText(/Тестов Тимур|Тимур Тестов/)).closest('.grid')
    await user.click(within(row).getByTitle('Удалить'))
    await user.click(within(dialog()).getByRole('button', { name: 'Удалить' }))
    await waitFor(() => expect(screen.queryByText(/Тестов Тимур|Тимур Тестов/)).toBeNull())
  })
})

describe('уведомления', () => {
  it('отметка прочитанным и удаление', async () => {
    const { user } = renderApp('/notifications')
    await screen.findByRole('heading', { level: 1, name: 'Уведомления' })
    const marks = await screen.findAllByTitle(/Отметить (не)?прочитанным/)
    const before = marks.length
    await user.click(marks[0])
    const del = screen.getAllByTitle('Удалить')
    await user.click(del[0])
    await waitFor(() => expect(screen.getAllByTitle('Удалить').length).toBeLessThan(before))
  })
})

describe('профиль', () => {
  it('сохраняется с пустым отчеством, пароли должны совпадать', async () => {
    const { user } = renderApp('/profile')
    const middle = await screen.findByLabelText('Отчество')
    await user.clear(middle)
    await user.type(screen.getByLabelText('Пароль'), 'newpass1')
    await user.type(screen.getByLabelText('Подтвердите пароль'), 'other')
    await user.click(screen.getByRole('button', { name: 'Сохранить' }))
    expect(await screen.findAllByText('Пароли не совпадают')).not.toHaveLength(0)

    await user.clear(screen.getByLabelText('Подтвердите пароль'))
    await user.type(screen.getByLabelText('Подтвердите пароль'), 'newpass1')
    await user.click(screen.getByRole('button', { name: 'Сохранить' }))
    expect(await screen.findByText('Профиль сохранён')).toBeInTheDocument()
  })
})
