import { useQuery } from '@tanstack/react-query'
import { RotateCcw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { categoriesApi, clientsApi } from '@/api'
import { keys, useApiMutation, useLookup, usePagedList } from '@/hooks/queries'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Field'
import { BackButton, PageHeader } from '@/components/ui/Page'
import { DataTable, PageSize, Pagination, SearchInput } from '@/components/ui/Table'
import { Checkbox } from '@/components/ui/Toggle'
import { Thumb } from '@/components/ui/Extra'
import { printBoxLabels } from '@/lib/print'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/utils'

const STATUS = [{ value: 'active', label: 'Активные' }, { value: 'archived', label: 'Архив' }, { value: 'all', label: 'Все' }]

function CellInput({ size, tone, value, onChange }) {
  return (
    <div className="flex h-8 overflow-hidden rounded-md border border-line bg-white">
      <span className={cn('flex w-8 shrink-0 items-center justify-center text-[12px] font-semibold text-white', tone)}>{size || '—'}</span>
      <input value={value} onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ''))} className="w-full min-w-0 px-2 text-[13px] outline-none" inputMode="decimal" />
    </div>
  )
}

function exportCsv(rows, name) {
  const head = ['Название', 'Категория', 'Цвет', 'Артикул', 'Баркод', 'Маркетплейс', 'Размер', 'Кол.', 'Цена']
  const body = rows.map((r) => [r.name, r.category, r.color, r.article, r.barcode, r.marketplace, r.size, r.qty, r.price])
  const csv = [head, ...body].map((l) => l.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';')).join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }))
  a.download = `${name}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}

export default function ClientProducts() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const mode = params.get('mode') || 'list' // list | prices | sizes
  const setMode = (m) => setParams(m === 'list' ? {} : { mode: m })

  const { data: client } = useQuery({ queryKey: [...keys.clients, 'item', id], queryFn: () => clientsApi.get(id) })
  const { data: categories } = useLookup('categories', () => categoriesApi.list({ limit: 100 }))
  const [filters, setFilters] = useState({ barcodeLike: '', articleLike: '', category: 'all', status: 'active' })
  const list = usePagedList([...keys.clientProducts, id], (p) => clientsApi.products(id, p), { filters })
  const rows = list.data?.items || []

  const [selected, setSelected] = useState(new Set())
  const [draft, setDraft] = useState({})
  useEffect(() => { setDraft(Object.fromEntries(rows.map((r) => [r.id, r]))) }, [list.data]) // eslint-disable-line react-hooks/exhaustive-deps

  const saveBulk = useApiMutation((items) => clientsApi.bulkUpdateProducts(id, items), {
    invalidate: [keys.clientProducts], success: 'Изменения сохранены', onSuccess: () => setMode('list'),
  })
  const sync = useApiMutation(() => clientsApi.syncProducts(id), { invalidate: [keys.clientProducts], success: (d) => `Синхронизировано продуктов: ${d.synced}` })

  const set = (k) => (v) => setFilters((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  const edit = (rid, k) => (v) => setDraft((d) => ({ ...d, [rid]: { ...d[rid], [k]: v } }))
  const num = (v) => Number(String(v).replace(',', '.')) || 0
  const title = `Продукты - ${client?.director ? `${client.director.lastName} ${client.director.firstName} ${client.director.middleName}` : client?.name || ''}`

  const selectedRows = rows.filter((r) => selected.has(r.id))
  const allOnPage = rows.length > 0 && rows.every((r) => selected.has(r.id))
  const togglePage = (on) => setSelected((s) => { const n = new Set(s); rows.forEach((r) => (on ? n.add(r.id) : n.delete(r.id))); return n })

  const printLabels = (items) => {
    if (!items.length) return toast.error('Выберите продукты')
    if (!printBoxLabels(items.map((r) => ({ number: r.barcode, count: r.qty })))) toast.error('Разрешите всплывающие окна')
  }

  const money = (k, tone) => ({ key: k, title: { price: 'Цена продукта', discountPrice: 'Цена со скидкой', fbsPrice: 'FBS цена', fbsCost: 'FBS себестоимость' }[k], width: '120px',
    render: (r) => <CellInput size={r.size} tone={tone} value={draft[r.id]?.[k] ?? ''} onChange={edit(r.id, k)} /> })
  const dim = (k, t) => ({ key: k, title: t, width: '100px', render: (r) => <CellInput size={r.size} tone="bg-primary" value={draft[r.id]?.[k] ?? ''} onChange={edit(r.id, k)} /> })

  const base = [
    { key: 'photo', title: 'Фото', width: '40px', render: (r) => <Thumb src={r.images?.[0]} /> },
    { key: 'name', title: 'Название', sortable: true, width: 'minmax(90px,1fr)' },
  ]
  const columns = mode === 'list' ? [
    ...base,
    { key: 'category', title: 'Категория', sortable: true },
    { key: 'color', title: 'Цвет' },
    { key: 'article', title: 'Артикул товара', sortable: true },
    { key: 'barcode', title: 'Баркод товара', render: (r) => <span className="text-primary">{r.barcode}</span> },
    { key: 'marketplace', title: 'Маркетплейс' },
    { key: 'size', title: 'Размер', width: '70px' },
    { key: 'qty', title: 'Кол.', sortable: true, width: '60px' },
  ] : [
    ...base,
    { key: 'article', title: 'Артикул товара', width: 'minmax(90px,1fr)' },
    { key: 'category', title: 'Категория', width: 'minmax(80px,1fr)' },
    { key: 'barcode', title: 'Баркод товара', width: '110px' },
    { key: 'marketplace', title: 'Маркетплейс', width: '90px' },
    ...(mode === 'prices'
      ? [money('price', 'bg-success'), money('discountPrice', 'bg-success'), money('fbsPrice', 'bg-primary'), money('fbsCost', 'bg-primary')]
      : [dim('weight', 'Вес, г'), dim('width', 'Ширина'), dim('length', 'Длина'), dim('height', 'Высота')]),
  ]

  const saveDraft = () => {
    const fields = mode === 'prices' ? ['price', 'discountPrice', 'fbsPrice', 'fbsCost'] : ['weight', 'width', 'length', 'height']
    saveBulk.mutate(rows.map((r) => ({ id: r.id, ...Object.fromEntries(fields.map((f) => [f, mode === 'prices' ? num(draft[r.id]?.[f]) : draft[r.id]?.[f] ?? ''])) })))
  }

  return (
    <>
      <PageHeader title={title}>
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Категория, артикул, номенклатура, баркод" className="w-full md:w-[260px]" />
        <BackButton to="/clients" />
        <Button variant="yellow" onClick={() => navigate('/settings/label-template')}>Шаблоны этикеток</Button>
        <Button onClick={() => navigate('new')} className="min-w-[84px]">Создать</Button>
      </PageHeader>

      <div className="mb-4 flex flex-wrap justify-end gap-2">
        <Button variant="green" onClick={() => navigate('link')}>Привязка продуктов</Button>
        <Button variant={mode === 'prices' ? 'orange' : 'orangeLight'} onClick={() => setMode(mode === 'prices' ? 'list' : 'prices')}>Установить цену</Button>
        <Button variant={mode === 'sizes' ? 'orange' : 'orangeLight'} onClick={() => setMode(mode === 'sizes' ? 'list' : 'sizes')}>Ввести размеры</Button>
        <Button variant="greenLight" disabled={!selected.size} onClick={() => printLabels(selectedRows)}>Скачать этикетки {selected.size}</Button>
        <Button variant="green" onClick={() => printLabels(rows)}>Сгенерировать этикетки</Button>
        <Button variant="green" onClick={() => exportCsv(rows, `products-${id}`)}>Экспорт</Button>
        <Button loading={sync.isPending} onClick={() => sync.mutate()}>Синхронизировать</Button>
      </div>

      <div className="mb-4"><PageSize value={list.limit} onChange={list.setLimit} /></div>
      <div className="mb-4 grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_auto]">
        <Input label="Баркод" value={filters.barcodeLike} onChange={set('barcodeLike')} />
        <Input label="Артикул" value={filters.articleLike} onChange={set('articleLike')} />
        <Select label="Категория" value={filters.category} onChange={set('category')} options={[{ value: 'all', label: 'Выбрать' }, ...(categories?.items || []).map((c) => ({ value: c.name, label: c.name }))]} />
        <Select label="Статус" value={filters.status} onChange={set('status')} options={STATUS} />
        <Button size="icon" className="h-10 w-10" title="Сбросить фильтры" onClick={() => setFilters({ barcodeLike: '', articleLike: '', category: 'all', status: 'active' })}><RotateCcw className="h-4 w-4" /></Button>
      </div>

      <DataTable
        loading={list.isLoading}
        rows={rows}
        sort={list.sort}
        onSort={list.toggleSort}
        leading={mode === 'list' ? {
          header: <Checkbox label="Выбрать все" checked={allOnPage} onChange={togglePage} />,
          cell: (r) => <Checkbox label="Выбрать" checked={selected.has(r.id)} onChange={(on) => setSelected((s) => { const n = new Set(s); on ? n.add(r.id) : n.delete(r.id); return n })} />,
        } : undefined}
        columns={columns}
      />
      <Pagination page={list.page} pages={list.data?.pages} onChange={list.setPage} />

      {mode !== 'list' && (
        <div className="sticky bottom-3 mt-4 flex justify-end gap-2">
          <Button variant="soft" onClick={() => setMode('list')}>Отменить</Button>
          <Button loading={saveBulk.isPending} onClick={saveDraft}>{mode === 'prices' ? 'Сохранить цены' : 'Сохранить размеры'}</Button>
        </div>
      )}
    </>
  )
}
