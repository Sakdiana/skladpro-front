import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { productsApi } from '@/api'
import { keys, useApiMutation, usePagedList } from '@/hooks/queries'
import { Button, IconButton } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { ConfirmDialog, Modal, ModalActions } from '@/components/ui/Modal'
import { BackButton, PageHeader } from '@/components/ui/Page'
import { DataTable, PageSize, Pagination, SearchInput } from '@/components/ui/Table'
import { money } from '@/lib/utils'

const empty = { name: '', price: '', cost: '', height: '', length: '', width: '', quantity: '' }
const isNum = (v) => v === '' || !isNaN(Number(String(v).replace(',', '.')))
const dec = (v) => money(v).replace(/\s/g, '')

export default function Products() {
  const list = usePagedList(keys.products, productsApi.list)
  const [mode, setMode] = useState(null) // 'create' | 'edit' | 'qty'
  const [row, setRow] = useState(null)
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState({})
  const [toDelete, setToDelete] = useState(null)

  const open = (m, r = null) => {
    setMode(m)
    setRow(r)
    setErrors({})
    if (m === 'edit') setForm({ name: r.name, price: dec(r.price), cost: dec(r.cost), height: dec(r.height), length: dec(r.length), width: dec(r.width) })
    else setForm(empty)
  }
  const close = () => setMode(null)

  const opts = { invalidate: [keys.products], onSuccess: close, onError: (e) => setErrors(e.errors || {}) }
  const create = useApiMutation(productsApi.create, { ...opts, success: 'Товар создан' })
  const update = useApiMutation((f) => productsApi.update(row.id, f), { ...opts, success: 'Товар сохранён' })
  const addQty = useApiMutation((q) => productsApi.addQuantity(row.id, q), { ...opts, success: 'Количество обновлено' })
  const remove = useApiMutation(productsApi.remove, { invalidate: [keys.products], success: 'Товар удалён', onSuccess: () => setToDelete(null) })

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const field = (k) => ({ name: k, value: form[k] ?? '', onChange: set(k), error: errors[k] })

  const submit = (e) => {
    e.preventDefault()
    const errs = {}
    if (mode === 'qty') {
      if (!/^-?\d+$/.test(String(form.quantity).trim())) errs.quantity = 'Введите целое число'
      setErrors(errs)
      if (!Object.keys(errs).length) addQty.mutate(Number(form.quantity))
      return
    }
    if (!form.name.trim()) errs.name = 'Введите название'
    for (const k of ['price', 'cost', 'height', 'length', 'width']) if (!isNum(form[k])) errs[k] = 'Число'
    if (mode === 'create' && !/^\d+$/.test(String(form.quantity).trim())) errs.quantity = 'Введите количество'
    setErrors(errs)
    if (Object.keys(errs).length) return
    if (mode === 'create') create.mutate(form)
    else update.mutate(form)
  }

  const pending = create.isPending || update.isPending || addQty.isPending

  return (
    <>
      <PageHeader title="Номенклатура товара">
        <SearchInput value={list.search} onChange={list.setSearch} className="w-full md:w-[240px]" />
        <BackButton to="/settings" />
        <Button onClick={() => open('create')} className="min-w-[84px]">Создать</Button>
      </PageHeader>
      <div className="mb-4"><PageSize value={list.limit} onChange={list.setLimit} /></div>
      <DataTable
        loading={list.isLoading}
        rows={list.data?.items}
        sort={list.sort}
        onSort={list.toggleSort}
        columns={[
          { key: 'name', title: 'Название', sortable: true },
          { key: 'price', title: 'Цена', sortable: true, render: (r) => money(r.price) },
          { key: 'cost', title: 'Себестоимость работы', sortable: true, render: (r) => money(r.cost) },
          { key: 'dims', title: 'Габариты', render: (r) => <span className="leading-snug">Высота: {dec(r.height)} Ширина: {dec(r.width)} Длина: {dec(r.length)}</span> },
          { key: 'quantity', title: 'Количество', sortable: true },
        ]}
        actions={(r) => (
          <>
            <IconButton tone="green" title="Добавить количество" onClick={() => open('qty', r)}><Plus className="h-4 w-4" /></IconButton>
            <IconButton tone="primary" title="Редактировать" onClick={() => open('edit', r)}><Pencil className="h-4 w-4" /></IconButton>
            <IconButton title="Удалить" onClick={() => setToDelete(r)}><Trash2 className="h-4 w-4" /></IconButton>
          </>
        )}
      />
      <Pagination page={list.page} pages={list.data?.pages} onChange={list.setPage} />

      <Modal open={!!mode} onClose={close} title={mode === 'create' ? 'Создать' : 'Редактировать'}>
        <form onSubmit={submit} noValidate className="space-y-3">
          {mode === 'qty' ? (
            <Input label="Количество" required help="Будет добавлено к текущему остатку. Чтобы списать — введите отрицательное число." autoFocus {...field('quantity')} />
          ) : (
            <>
              <Input label="Название" autoFocus {...field('name')} />
              <div className="grid grid-cols-2 gap-3">
                <Input label="Цена" inputMode="decimal" {...field('price')} />
                <Input label="Себестоимость работы" inputMode="decimal" {...field('cost')} />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Input label="Высота" inputMode="decimal" {...field('height')} />
                <Input label="Длина" inputMode="decimal" {...field('length')} />
                <Input label="Ширина" inputMode="decimal" {...field('width')} />
              </div>
              {mode === 'create' && <Input label="Количество" required inputMode="numeric" {...field('quantity')} />}
            </>
          )}
          <ModalActions onCancel={close} loading={pending} />
        </form>
      </Modal>

      <ConfirmDialog open={!!toDelete} onClose={() => setToDelete(null)} title="Удалить товар?" text={toDelete?.name} loading={remove.isPending} onConfirm={() => remove.mutate(toDelete.id)} />
    </>
  )
}
