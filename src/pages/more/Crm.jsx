import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { crmApi, lookupsApi } from '@/api'
import { keys, useApiMutation, useLookup, usePagedList } from '@/hooks/queries'
import { Button, IconButton } from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Field'
import { ConfirmDialog, Modal, ModalActions } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/Page'
import { DataTable, PageSize, Pagination, SearchInput } from '@/components/ui/Table'
import { fmtDateTime } from '@/components/ui/Extra'
import { cn, money } from '@/lib/utils'
import { req, useFormModal } from './useFormModal'

export const CRM_STATUS = [
  { value: 'new', label: 'Новый', tone: 'bg-primary' },
  { value: 'work', label: 'В работе', tone: 'bg-warning' },
  { value: 'done', label: 'Выполнен', tone: 'bg-success' },
  { value: 'canceled', label: 'Отменён', tone: 'bg-muted' },
]

export default function Crm() {
  const [status, setStatus] = useState('all')
  const list = usePagedList(keys.crm, crmApi.list, { filters: { status } })
  const { data: employees } = useLookup('employees', lookupsApi.employees)
  const m = useFormModal({ customer: '', phone: '', receiver: '', status: 'new', products: '', amount: '', comment: '' })
  const [toDelete, setToDelete] = useState(null)

  const save = useApiMutation((f) => (m.isEdit ? crmApi.update(m.row.id, f) : crmApi.create(f)), {
    invalidate: [keys.crm], success: m.isEdit ? 'Заказ сохранён' : 'Заказ создан', onSuccess: m.close,
  })
  const setRowStatus = useApiMutation(({ row, value }) => crmApi.update(row.id, { ...row, status: value }), { invalidate: [keys.crm], success: 'Статус изменён' })
  const remove = useApiMutation(crmApi.remove, { invalidate: [keys.crm], success: 'Заказ удалён', onSuccess: () => setToDelete(null) })

  const submit = (e) => {
    e.preventDefault()
    if (m.check({ customer: req('Укажите заказчика'), phone: (v) => (!v || /^\d{10,15}$/.test(v) ? '' : '10–15 цифр'), amount: (v) => (v === '' || !isNaN(Number(String(v).replace(',', '.'))) ? '' : 'Число') })) save.mutate(m.form)
  }

  return (
    <>
      <PageHeader title="CRM - заказы">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Заказчик, телефон, продукты" className="w-full md:w-[240px]" />
        <Button onClick={() => m.open()} className="min-w-[84px]">Создать</Button>
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <PageSize value={list.limit} onChange={list.setLimit} />
        {[{ value: 'all', label: 'Все' }, ...CRM_STATUS].map((s) => (
          <button key={s.value} onClick={() => setStatus(s.value)} className={cn('h-9 rounded-lg px-3 text-xs font-semibold', status === s.value ? 'bg-primary text-white' : 'bg-white text-primary')}>{s.label}</button>
        ))}
      </div>
      <DataTable
        loading={list.isLoading}
        rows={list.data?.items}
        sort={list.sort}
        onSort={list.toggleSort}
        columns={[
          { key: 'id', title: 'ID', sortable: true, width: '70px' },
          { key: 'customer', title: 'Заказчик', sortable: true },
          { key: 'receiver', title: 'Принят' },
          { key: 'status', title: 'Статус', width: '130px', render: (r) => {
            const s = CRM_STATUS.find((x) => x.value === r.status)
            return (
              <select value={r.status} onChange={(e) => setRowStatus.mutate({ row: r, value: e.target.value })} className={cn('h-6 rounded-md px-2 text-[12px] font-semibold text-white outline-none', s?.tone)} aria-label="Статус">
                {CRM_STATUS.map((o) => <option key={o.value} value={o.value} className="bg-white text-ink">{o.label}</option>)}
              </select>
            )
          } },
          { key: 'products', title: 'Продукты' },
          { key: 'amount', title: 'Сумма', sortable: true, render: (r) => `${money(r.amount)} ₽` },
          { key: 'date', title: 'Дата', sortable: true, render: (r) => fmtDateTime(r.date) },
        ]}
        actions={(r) => (
          <>
            <IconButton tone="primary" title="Редактировать" onClick={() => m.open(r)}><Pencil className="h-4 w-4" /></IconButton>
            <IconButton title="Удалить" onClick={() => setToDelete(r)}><Trash2 className="h-4 w-4" /></IconButton>
          </>
        )}
      />
      <Pagination page={list.page} pages={list.data?.pages} onChange={list.setPage} />

      <Modal open={m.isOpen} onClose={m.close} title={m.isEdit ? `Заказ #${m.row.id}` : 'Новый заказ'} className="max-w-[520px]">
        <form onSubmit={submit} noValidate className="grid gap-3 sm:grid-cols-2">
          <Input label="Заказчик" required autoFocus {...m.field('customer')} />
          <Input label="Телефон" inputMode="numeric" {...m.field('phone')} />
          <Select label="Принят" placeholder="Выбрать" options={employees || []} {...m.field('receiver')} />
          <Select label="Статус" options={CRM_STATUS} {...m.field('status')} />
          <Input label="Продукты" {...m.field('products')} />
          <Input label="Сумма, ₽" inputMode="decimal" {...m.field('amount')} />
          <Textarea className="sm:col-span-2" label="Комментарий" {...m.field('comment')} />
          <div className="sm:col-span-2"><ModalActions onCancel={m.close} loading={save.isPending} /></div>
        </form>
      </Modal>
      <ConfirmDialog open={!!toDelete} onClose={() => setToDelete(null)} title="Удалить заказ?" text={`Заказ #${toDelete?.id}`} loading={remove.isPending} onConfirm={() => remove.mutate(toDelete.id)} />
    </>
  )
}
