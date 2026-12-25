import { Barcode as BarcodeIcon, Eye, Trash2, UserRound } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { clientsApi, lookupsApi, requestsApi, requestTypesApi } from '@/api'
import { keys, useApiMutation, useLookup, usePagedList } from '@/hooks/queries'
import { Button, IconButton } from '@/components/ui/Button'
import { Select } from '@/components/ui/Field'
import { ConfirmDialog, Modal, ModalActions } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/Page'
import { DataTable, PageSize, Pagination, SearchInput } from '@/components/ui/Table'
import { fmtDate } from '@/components/ui/Extra'
import { useToast } from '@/components/ui/Toast'

const all = (items, map) => [{ value: 'all', label: 'Все' }, ...(items || []).map(map)]

export default function RequestsList() {
  const navigate = useNavigate()
  const toast = useToast()
  const [filters, setFilters] = useState({ clientId: 'all', typeId: 'all', stage: 'all', executor: 'all', status: 'active' })
  const list = usePagedList(keys.requests, requestsApi.list, { filters })
  const { data: clients } = useLookup('clients', () => clientsApi.list({ limit: 100 }))
  const { data: types } = useRequestTypesLookup()
  const { data: employees } = useLookup('employees', lookupsApi.employees)
  const { data: stages } = useLookup('stages', lookupsApi.stageOptions)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ clientId: '', typeId: '', executor: '' })
  const [errors, setErrors] = useState({})
  const [toDelete, setToDelete] = useState(null)

  const create = useApiMutation(requestsApi.create, { invalidate: [keys.requests], success: (r) => `Заявка ${r.number} создана`, onSuccess: () => setCreating(false) })
  const remove = useApiMutation(requestsApi.remove, { invalidate: [keys.requests], success: 'Заявка удалена', onSuccess: () => setToDelete(null) })
  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }))

  const submit = (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.clientId) errs.clientId = 'Выберите клиента'
    if (!form.typeId) errs.typeId = 'Выберите тип'
    setErrors(errs)
    if (!Object.keys(errs).length) create.mutate(form)
  }

  return (
    <>
      <PageHeader title="Центр заявок">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Поиск по номеру поставки" className="w-full md:w-[220px]" />
        <Button variant="orange" onClick={() => navigate('warehouses')}>Склады</Button>
        <Button variant="green" onClick={() => navigate('types')}>Типы заявок</Button>
        <Button variant="yellow" onClick={() => navigate('/settings/products')}>Нм. товара</Button>
        <Button variant="yellow" onClick={() => navigate('/settings/services')}>Нм. услуг</Button>
        <Button onClick={() => { setForm({ clientId: '', typeId: '', executor: '' }); setErrors({}); setCreating(true) }}>Создать заявку</Button>
      </PageHeader>
      <div className="mb-4"><PageSize value={list.limit} onChange={list.setLimit} /></div>
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Select label="Клиент" value={filters.clientId} onChange={set('clientId')} options={all(clients?.items, (c) => ({ value: c.id, label: c.name }))} />
        <Select label="Тип заявки" value={filters.typeId} onChange={set('typeId')} options={all(types?.items, (t) => ({ value: t.id, label: t.name }))} />
        <Select label="Этап заявки" value={filters.stage} onChange={set('stage')} options={all(stages, (s) => ({ value: s, label: s }))} />
        <Select label="Исполнитель" value={filters.executor} onChange={set('executor')} options={all(employees, (s) => ({ value: s, label: s }))} />
        <Select label="Статус" value={filters.status} onChange={set('status')} options={[{ value: 'active', label: 'Активные' }, { value: 'archived', label: 'Архив' }, { value: 'all', label: 'Все' }]} />
      </div>
      <DataTable
        loading={list.isLoading}
        rows={list.data?.items}
        sort={list.sort}
        onSort={list.toggleSort}
        columns={[
          { key: 'number', title: 'Номер поставки', sortable: true, render: (r) => <span className="text-primary">{r.number}</span> },
          { key: 'date', title: 'Дата создания', sortable: true, render: (r) => fmtDate(r.date) },
          { key: 'entity', title: 'Юридическое лицо', width: 'minmax(150px,1.2fr)' },
          { key: 'type', title: 'Тип заявки', sortable: true, width: 'minmax(150px,1.2fr)', render: (r) => <span className="line-clamp-2">{r.type}</span> },
          { key: 'stage', title: 'Этап', render: (r) => <span className="flex items-center gap-2"><span className="rounded-md bg-primary px-2 py-0.5 text-[12px] font-semibold text-white">{r.stage}</span>{r.time}</span> },
          { key: 'executor', title: 'Исполнитель' },
        ]}
        actions={(r) => (
          <>
            <IconButton tone="green" title="Исполнитель" onClick={() => toast.success(`Исполнитель: ${r.executor}`)}><UserRound className="h-4 w-4" /></IconButton>
            <IconButton tone="green" title="Штрихкоды" onClick={() => navigate('/settings/boxes')}><BarcodeIcon className="h-4 w-4" /></IconButton>
            <IconButton tone="primary" title="Просмотр" onClick={() => toast.success(`Заявка ${r.number}: ${r.type}`)}><Eye className="h-4 w-4" /></IconButton>
            <IconButton title="Удалить" onClick={() => setToDelete(r)}><Trash2 className="h-4 w-4" /></IconButton>
          </>
        )}
      />
      <Pagination page={list.page} pages={list.data?.pages} onChange={list.setPage} />

      <Modal open={creating} onClose={() => setCreating(false)} title="Создать заявку">
        <form onSubmit={submit} noValidate className="space-y-3">
          <Select label="Клиент" required placeholder="Выбрать" value={form.clientId} error={errors.clientId} onChange={(e) => setForm((f) => ({ ...f, clientId: e.target.value }))} options={(clients?.items || []).map((c) => ({ value: c.id, label: c.name }))} />
          <Select label="Тип заявки" required placeholder="Выбрать" value={form.typeId} error={errors.typeId} onChange={(e) => setForm((f) => ({ ...f, typeId: e.target.value }))} options={(types?.items || []).map((t) => ({ value: t.id, label: t.name }))} />
          <Select label="Исполнитель" placeholder="Выбрать" value={form.executor} onChange={(e) => setForm((f) => ({ ...f, executor: e.target.value }))} options={employees || []} />
          <ModalActions onCancel={() => setCreating(false)} loading={create.isPending} submitText="Создать" />
        </form>
      </Modal>
      <ConfirmDialog open={!!toDelete} onClose={() => setToDelete(null)} title="Удалить заявку?" text={toDelete?.number} loading={remove.isPending} onConfirm={() => remove.mutate(toDelete.id)} />
    </>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useRequestTypesLookup() {
  return useLookup('request-types', () => requestTypesApi.list({ limit: 100 }))
}
