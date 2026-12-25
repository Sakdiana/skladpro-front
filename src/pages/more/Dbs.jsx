import { useQuery } from '@tanstack/react-query'
import { CheckCircle2, Package, Pencil, Trash2, Truck } from 'lucide-react'
import { useState } from 'react'
import { clientsApi, deliveriesApi, lookupsApi } from '@/api'
import { keys, useApiMutation, useLookup, usePagedList } from '@/hooks/queries'
import { Button, IconButton } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Field'
import { ConfirmDialog, Modal, ModalActions } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/Page'
import { DataTable, PageSize, Pagination, SearchInput } from '@/components/ui/Table'
import { fmtDate } from '@/components/ui/Extra'
import { cn, money } from '@/lib/utils'
import { req, useFormModal } from './useFormModal'

const STATUS = [
  { value: 'new', label: 'Новая', tone: 'bg-primary', soft: 'bg-primary-soft text-primary', icon: Package },
  { value: 'transit', label: 'В пути', tone: 'bg-warning', soft: 'bg-warning-soft text-warning', icon: Truck },
  { value: 'delivered', label: 'Доставлена', tone: 'bg-success', soft: 'bg-success-soft text-success', icon: CheckCircle2 },
]

export default function Dbs() {
  const [filters, setFilters] = useState({ status: 'all', clientId: 'all' })
  const list = usePagedList(keys.deliveries, deliveriesApi.list, { filters })
  const { data: stats } = useQuery({ queryKey: [...keys.deliveries, 'stats'], queryFn: deliveriesApi.stats })
  const { data: clients } = useLookup('clients', () => clientsApi.list({ limit: 100 }))
  const { data: employees } = useLookup('employees', lookupsApi.employees)
  const today = new Date().toISOString().slice(0, 10)
  const m = useFormModal({ clientId: '', address: '', recipient: '', phone: '', courier: '', date: today, status: 'new', cost: '' })
  const [toDelete, setToDelete] = useState(null)

  const save = useApiMutation((f) => (m.isEdit ? deliveriesApi.update(m.row.id, f) : deliveriesApi.create(f)), {
    invalidate: [keys.deliveries], success: m.isEdit ? 'Доставка сохранена' : 'Доставка создана', onSuccess: m.close,
  })
  const setRowStatus = useApiMutation(({ row, value }) => deliveriesApi.update(row.id, { ...row, status: value }), { invalidate: [keys.deliveries], success: 'Статус изменён' })
  const remove = useApiMutation(deliveriesApi.remove, { invalidate: [keys.deliveries], success: 'Доставка удалена', onSuccess: () => setToDelete(null) })

  const submit = (e) => {
    e.preventDefault()
    if (m.check({ clientId: req('Выберите клиента'), address: req('Введите адрес'), date: req('Укажите дату'), phone: (v) => (!v || /^\d{10,15}$/.test(v) ? '' : '10–15 цифр') })) save.mutate(m.form)
  }

  return (
    <>
      <PageHeader title="DBS система">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Номер, адрес, получатель" className="w-full md:w-[240px]" />
        <Button onClick={() => m.open()}>Создать доставку</Button>
      </PageHeader>

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {STATUS.map((s) => (
          <button key={s.value} onClick={() => setFilters((f) => ({ ...f, status: f.status === s.value ? 'all' : s.value }))}
            className={cn('flex h-14 items-center gap-3 rounded-xl bg-white px-4 text-left text-xs transition', filters.status === s.value && 'ring-2 ring-primary/40')}>
            <span className={cn('flex h-8 w-8 items-center justify-center rounded-lg', s.soft)}><s.icon className="h-4 w-4" /></span>
            {s.label}: <b className="text-base">{stats?.[s.value] ?? '…'}</b>
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <PageSize value={list.limit} onChange={list.setLimit} />
        <Select className="w-[240px]" label="Клиент" value={filters.clientId} onChange={(e) => setFilters((f) => ({ ...f, clientId: e.target.value }))}
          options={[{ value: 'all', label: 'Все' }, ...(clients?.items || []).map((c) => ({ value: c.id, label: c.name }))]} />
        <Select className="w-[160px]" label="Статус" value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))} options={[{ value: 'all', label: 'Все' }, ...STATUS]} />
      </div>

      <DataTable
        loading={list.isLoading}
        rows={list.data?.items}
        sort={list.sort}
        onSort={list.toggleSort}
        columns={[
          { key: 'number', title: 'Номер', sortable: true, width: '90px', render: (r) => <span className="text-primary">{r.number}</span> },
          { key: 'client', title: 'Клиент', width: 'minmax(160px,1.3fr)' },
          { key: 'address', title: 'Адрес', width: 'minmax(160px,1.3fr)' },
          { key: 'recipient', title: 'Получатель', render: (r) => <span>{r.recipient}<span className="block text-[12px] text-muted">{r.phone}</span></span> },
          { key: 'courier', title: 'Курьер' },
          { key: 'date', title: 'Дата', sortable: true, width: '90px', render: (r) => fmtDate(r.date) },
          { key: 'cost', title: 'Стоимость', width: '90px', render: (r) => `${money(r.cost)} ₽` },
          { key: 'status', title: 'Статус', width: '120px', render: (r) => {
            const s = STATUS.find((x) => x.value === r.status)
            return (
              <select value={r.status} onChange={(e) => setRowStatus.mutate({ row: r, value: e.target.value })} className={cn('h-6 rounded-md px-2 text-[12px] font-semibold text-white outline-none', s?.tone)} aria-label="Статус">
                {STATUS.map((o) => <option key={o.value} value={o.value} className="bg-white text-ink">{o.label}</option>)}
              </select>
            )
          } },
        ]}
        actions={(r) => (
          <>
            <IconButton tone="primary" title="Редактировать" onClick={() => m.open({ ...r, clientId: String(r.clientId) })}><Pencil className="h-4 w-4" /></IconButton>
            <IconButton title="Удалить" onClick={() => setToDelete(r)}><Trash2 className="h-4 w-4" /></IconButton>
          </>
        )}
      />
      <Pagination page={list.page} pages={list.data?.pages} onChange={list.setPage} />

      <Modal open={m.isOpen} onClose={m.close} title={m.isEdit ? `Доставка ${m.row.number}` : 'Новая доставка'} className="max-w-[520px]">
        <form onSubmit={submit} noValidate className="grid gap-3 sm:grid-cols-2">
          <Select className="sm:col-span-2" label="Клиент" required placeholder="Выбрать" options={(clients?.items || []).map((c) => ({ value: c.id, label: c.name }))} {...m.field('clientId')} />
          <Input className="sm:col-span-2" label="Адрес доставки" required {...m.field('address')} />
          <Input label="Получатель" {...m.field('recipient')} />
          <Input label="Телефон получателя" inputMode="numeric" {...m.field('phone')} />
          <Select label="Курьер" placeholder="Выбрать" options={employees || []} {...m.field('courier')} />
          <Input label="Дата" required type="date" {...m.field('date')} />
          <Select label="Статус" options={STATUS} {...m.field('status')} />
          <Input label="Стоимость, ₽" inputMode="decimal" {...m.field('cost')} />
          <div className="sm:col-span-2"><ModalActions onCancel={m.close} loading={save.isPending} /></div>
        </form>
      </Modal>
      <ConfirmDialog open={!!toDelete} onClose={() => setToDelete(null)} title="Удалить доставку?" text={toDelete?.number} loading={remove.isPending} onConfirm={() => remove.mutate(toDelete.id)} />
    </>
  )
}
