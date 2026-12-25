import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { profileApi, settingsApi } from '@/api'
import { useToast } from '@/components/ui/Toast'

export const keys = {
  me: ['me'],
  settings: ['settings'],
  dashboard: ['dashboard'],
  warehouses: ['warehouses'],
  companies: ['companies'],
  boxes: ['boxes'],
  services: ['services'],
  products: ['products'],
  label: ['label-template'],
  notifications: ['notifications'],
  stock: ['stock'],
  clients: ['clients'],
  clientProducts: ['client-products'],
  linkProducts: ['link-products'],
  messages: ['messages'],
  characteristics: ['characteristics'],
  categories: ['categories'],
  requests: ['requests'],
  requestWarehouses: ['request-warehouses'],
  requestTypes: ['request-types'],
  events: ['events'],
  documents: ['documents'],
  employees: ['employees'],
  crm: ['crm-orders'],
  deliveries: ['deliveries'],
}

export const useMe = () => useQuery({ queryKey: keys.me, queryFn: profileApi.me })
export const useSettings = () => useQuery({ queryKey: keys.settings, queryFn: settingsApi.get, staleTime: 60_000 })

/** Список с пагинацией, поиском и сортировкой */
export function usePagedList(key, fetcher, { limit: initialLimit = 10, filters = {} } = {}) {
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(initialLimit)
  const [search, setSearch] = useState('')
  const debounced = useDebounce(search, 350)
  const [sort, setSort] = useState({ field: null, order: 'asc' })

  const filtersKey = JSON.stringify(filters)
  useEffect(() => setPage(1), [debounced, limit, filtersKey])

  const params = { ...filters, page, limit, search: debounced || undefined, sort: sort.field || undefined, order: sort.field ? sort.order : undefined }
  const query = useQuery({ queryKey: [...key, params], queryFn: () => fetcher(params), placeholderData: keepPreviousData })

  // если удалили последнюю запись на странице — откатываемся назад
  const pages = query.data?.pages
  useEffect(() => { if (pages && page > pages) setPage(pages) }, [pages, page])

  const toggleSort = (field) =>
    setSort((s) => (s.field !== field ? { field, order: 'asc' } : s.order === 'asc' ? { field, order: 'desc' } : { field: null, order: 'asc' }))

  return { ...query, page, setPage, limit, setLimit, search, setSearch, sort, toggleSort }
}

/** Мутация, которая инвалидирует ключ и показывает тосты */
export function useApiMutation(mutationFn, { invalidate = [], success, onSuccess, onError } = {}) {
  const qc = useQueryClient()
  const toast = useToast()
  return useMutation({
    mutationFn,
    onSuccess: (data, vars) => {
      invalidate.forEach((k) => qc.invalidateQueries({ queryKey: k }))
      if (success) toast.success(typeof success === 'function' ? success(data, vars) : success)
      onSuccess?.(data, vars)
    },
    onError: (err, vars) => {
      toast.error(err?.message || 'Что-то пошло не так')
      onError?.(err, vars)
    },
  })
}

export function useDebounce(value, delay) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return v
}

export const useLookup = (key, fn) => useQuery({ queryKey: ['lookup', key], queryFn: fn, staleTime: 5 * 60_000 })
