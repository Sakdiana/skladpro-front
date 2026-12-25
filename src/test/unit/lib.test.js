import { describe, expect, it, vi } from 'vitest'
import { AUTH_EVENT, clearToken, getToken, isAuthed, setToken } from '@/lib/auth'
import { cn, initials, money } from '@/lib/utils'
import { setRefreshing } from '@/lib/refresh'
import { MENU } from '@/lib/menu'

describe('auth', () => {
  it('сохраняет и удаляет токен с оповещением', () => {
    const spy = vi.fn()
    window.addEventListener(AUTH_EVENT, spy)
    expect(isAuthed()).toBe(false)
    setToken('abc')
    expect(getToken()).toBe('abc')
    expect(isAuthed()).toBe(true)
    clearToken()
    expect(getToken()).toBeNull()
    expect(spy).toHaveBeenCalledTimes(2)
    clearToken() // повторный выход без токена не шлёт событие
    expect(spy).toHaveBeenCalledTimes(2)
    window.removeEventListener(AUTH_EVENT, spy)
  })
})

describe('utils', () => {
  it('cn склеивает только заданные классы', () => {
    expect(cn('a', false, null, 'b', undefined, '')).toBe('a b')
  })
  it('money форматирует рубли с двумя знаками', () => {
    expect(money(1234.5)).toMatch(/^1\s234,50$/)
    expect(money(null)).toBe('0,00')
    expect(money('abc')).toBe('0,00')
    expect(money('1 200,5')).toMatch(/^1\s200,50$/)
    expect(money(undefined)).toBe('0,00')
  })
  it('initials берёт первые буквы двух слов', () => {
    expect(initials('Бекмурзаева Диана')).toBe('БД')
    expect(initials('иван')).toBe('И')
    expect(initials('')).toBe('')
    expect(initials(undefined)).toBe('')
  })
  it('setRefreshing не падает без подписчиков', () => {
    expect(() => { setRefreshing(true); setRefreshing(false) }).not.toThrow()
  })
})

describe('меню', () => {
  it('у пунктов уникальные ключи и адреса, нет вписанных вручную счётчиков', () => {
    const keys = MENU.map((m) => m.key)
    expect(new Set(keys).size).toBe(keys.length)
    expect(new Set(MENU.map((m) => m.to)).size).toBe(MENU.length)
    expect(MENU.some((m) => typeof m.badge === 'number')).toBe(false)
  })
})
