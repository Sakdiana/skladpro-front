import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { servicesApi } from '@/api'
import { keys, useApiMutation, usePagedList } from '@/hooks/queries'
import { Button, IconButton } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { ConfirmDialog, Modal, ModalActions } from '@/components/ui/Modal'
import { BackButton, PageHeader } from '@/components/ui/Page'
import { DataTable, PageSize, Pagination, SearchInput } from '@/components/ui/Table'
import { money } from '@/lib/utils'

const empty = { name: '', price: '', cost: '' }

export default function Services() {
  const list = usePagedList(keys.services, servicesApi.list)
  const [editing, setEditing] = useState(null) // null | {} (создание) | row
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState({})
  const [toDelete, setToDelete] = useState(null)

  const openForm = (row) => {
    setEditing(row || {})
    setForm(row ? { name: row.name, price: money(row.price).replace(/\s/g, ''), cost: money(row.cost).replace(/\s/g, '') } : empty)
    setErrors({})
  }
  const close = () => setEditing(null)

  const save = useApiMutation((f) => (editing?.id ? servicesApi.update(editing.id, f) : servicesApi.create(f)), {
    invalidate: [keys.services],
    success: editing?.id ? 'Услуга сохранена' : 'Услуга создана',
    onSuccess: close,
    onError: (e) => setErrors(e.errors || {}),
  })
  const remove = useApiMutation(servicesApi.remove, { invalidate: [keys.services], success: 'Услуга удалена', onSuccess: () => setToDelete(null) })

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const submit = (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.name.trim()) errs.name = 'Введите вид услуги'
    if (form.price === '' || isNaN(Number(String(form.price).replace(',', '.')))) errs.price = 'Введите цену'
    if (form.cost !== '' && isNaN(Number(String(form.cost).replace(',', '.')))) errs.cost = 'Введите число'
    setErrors(errs)
    if (!Object.keys(errs).length) save.mutate(form)
  }

  return (
    <>
      <PageHeader title="Номенклатура Услуг">
        <SearchInput value={list.search} onChange={list.setSearch} className="w-full md:w-[240px]" />
        <BackButton to="/settings" />
        <Button onClick={() => openForm()} className="min-w-[84px]">Создать</Button>
      </PageHeader>
      <div className="mb-4"><PageSize value={list.limit} onChange={list.setLimit} /></div>
      <DataTable
        loading={list.isLoading}
        rows={list.data?.items}
        sort={list.sort}
        onSort={list.toggleSort}
        columns={[
          { key: 'name', title: 'Вид услуги', sortable: true, width: 'minmax(220px,1.3fr)' },
          { key: 'price', title: 'Цена', sortable: true, render: (r) => money(r.price) },
          { key: 'cost', title: 'Себестоимость работы', sortable: true, render: (r) => money(r.cost) },
        ]}
        actions={(r) => (
          <>
            <IconButton tone="primary" title="Редактировать" onClick={() => openForm(r)}><Pencil className="h-4 w-4" /></IconButton>
            <IconButton title="Удалить" onClick={() => setToDelete(r)}><Trash2 className="h-4 w-4" /></IconButton>
          </>
        )}
      />
      <Pagination page={list.page} pages={list.data?.pages} onChange={list.setPage} />

      <Modal open={!!editing} onClose={close} title={editing?.id ? 'Редактировать' : 'Создать'}>
        <form onSubmit={submit} noValidate className="space-y-3">
          <Input label="Вид услуги" name="name" value={form.name} onChange={set('name')} error={errors.name} autoFocus />
          <Input label="Цена" name="price" inputMode="decimal" value={form.price} onChange={set('price')} error={errors.price} />
          <Input label="Себестоимость работы" name="cost" inputMode="decimal" value={form.cost} onChange={set('cost')} error={errors.cost} />
          <ModalActions onCancel={close} loading={save.isPending} />
        </form>
      </Modal>

      <ConfirmDialog open={!!toDelete} onClose={() => setToDelete(null)} title="Удалить услугу?" text={toDelete?.name} loading={remove.isPending} onConfirm={() => remove.mutate(toDelete.id)} />
    </>
  )
}
