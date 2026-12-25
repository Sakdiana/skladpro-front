import { beforeEach, describe, expect, it } from 'vitest'
import { api } from '@/api/client'
import { authApi, calendarApi, clientsApi, profileApi, servicesApi } from '@/api'
import { clearToken, getToken, setToken } from '@/lib/auth'

// Демо-API (тот же контракт, что у бэка): ответы, ошибки, пагинация, CRUD
describe('демо-API', () => {
  beforeEach(() => setToken('test-token'))

  it('без токена отвечает 401 и выходит из системы', async () => {
    clearToken()
    await expect(profileApi.me()).rejects.toMatchObject({ status: 401 })
  })

  it('ответ 401 стирает сохранённый токен', async () => {
    setToken('x')
    localStorage.removeItem('token') // имитируем отозванный токен: запрос уйдёт без заголовка
    await expect(profileApi.me()).rejects.toMatchObject({ status: 401 })
    expect(getToken()).toBeNull()
  })

  it('вход: неверный пароль 422, верный выдаёт токен', async () => {
    clearToken()
    await expect(authApi.login({ email: 'admin@example.com', password: 'wrong' })).rejects.toMatchObject({ status: 422, message: 'Неверная почта или пароль' })
    await expect(authApi.login({ email: '', password: '' })).rejects.toMatchObject({ status: 422, errors: { email: expect.any(String), password: expect.any(String) } })
    const res = await authApi.login({ email: ' ADMIN@example.com ', password: 'password' })
    expect(res.token).toMatch(/^mock-/)
  })

  it('профиль не отдаёт пароль', async () => {
    const me = await profileApi.me()
    expect(me).not.toHaveProperty('password')
    expect(me.email).toBe('admin@example.com')
  })

  it('список: пагинация, поиск, сортировка', async () => {
    const page = await servicesApi.list({ page: 2, limit: 5 })
    expect(page).toMatchObject({ page: 2, limit: 5 })
    expect(page.items).toHaveLength(5)
    expect(page.pages).toBe(Math.ceil(page.total / 5))
    const sorted = await servicesApi.list({ limit: 100, sort: 'price', order: 'desc' })
    const prices = sorted.items.map((s) => Number(s.price))
    expect(prices).toEqual([...prices].sort((a, b) => b - a))
    const name = sorted.items[0].name
    const found = await servicesApi.list({ search: name.slice(0, 5) })
    expect(found.items.every((s) => s.name.toLowerCase().includes(name.slice(0, 5).toLowerCase()))).toBe(true)
  })

  it('CRUD: создание, обязательные поля, изменение, удаление', async () => {
    await expect(servicesApi.create({ name: '' })).rejects.toMatchObject({ status: 422 })
    const created = await servicesApi.create({ name: 'Тестовая услуга', price: '150', cost: '' })
    expect(created.id).toBeGreaterThan(0)
    const updated = await servicesApi.update(created.id, { name: 'Новое имя', price: 200 })
    expect(updated.name).toBe('Новое имя')
    await servicesApi.remove(created.id)
    await expect(servicesApi.get(created.id)).rejects.toMatchObject({ status: 404 })
  })

  it('календарь: записи с видом, временем и проверкой времени', async () => {
    await expect(calendarApi.create({ date: '2026-12-26', title: 'Иван', time: '25:00' })).rejects.toMatchObject({ status: 422 })
    const e = await calendarApi.create({ date: '2026-12-26', time: '09:30', type: 'delivery', title: 'Иван', note: 'Склад WB' })
    expect(e).toMatchObject({ type: 'delivery', time: '09:30', note: 'Склад WB' })
    const list = await calendarApi.events({ from: '2026-12-26', to: '2026-12-26' })
    expect(list.map((x) => x.id)).toContain(e.id)
    const bogus = await calendarApi.create({ date: '2026-12-27', title: 'Пётр', type: 'unknown' })
    expect(bogus.type).toBe('shift')
    await calendarApi.remove(e.id)
    expect((await calendarApi.events({ from: '2026-12-26', to: '2026-12-26' })).map((x) => x.id)).not.toContain(e.id)
  })

  it('неизвестный адрес отвечает 404 с понятным текстом', async () => {
    await expect(api.get('/no-such-endpoint')).rejects.toMatchObject({ status: 404, message: expect.stringContaining('не найден') })
  })

  it('клиенты: список и удаление', async () => {
    const list = await clientsApi.list({})
    expect(list.total).toBeGreaterThan(0)
    await clientsApi.remove(list.items[0].id)
    expect((await clientsApi.list({})).total).toBe(list.total - 1)
  })
})
