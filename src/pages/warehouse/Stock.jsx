import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { clientsApi, stockApi } from '@/api'
import { keys, useApiMutation, useLookup, usePagedList } from '@/hooks/queries'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Field'
import { Modal, ModalActions } from '@/components/ui/Modal'
import { BackButton, PageHeader } from '@/components/ui/Page'
import { DataTable, PageSize, Pagination, SearchInput } from '@/components/ui/Table'
import { Checkbox } from '@/components/ui/Toggle'
import { CellPill, DateInput, StatusPill, Thumb, ViewToggle, fmtDateTime } from '@/components/ui/Extra'
import { cn } from '@/lib/utils'

const STATUS = [{ value: 'all', label: 'Все' }, { value: 'arrival', label: 'Прибытие' }, { value: 'departure', label: 'Отбытие' }]

/** Общая логика списка склада: фильтры, выбор строк. nominal=true — страница номинальной приёмки */
function useStock(nominal) {
  const [filters, setFilters] = useState({ status: 'all', clientId: 'all', from: '', to: '' })
  const list = usePagedList(keys.stock, stockApi.list, { filters: { ...filters, ...(nominal ? { nominal: true } : {}) } })
  const [selected, setSelected] = useState(new Set())
  const rows = list.data?.items || []
  const toggle = (id, on) => setSelected((s) => { const n = new Set(s); on ? n.add(id) : n.delete(id); return n })
  const togglePage = (on) => setSelected((s) => { const n = new Set(s); rows.forEach((r) => (on ? n.add(r.id) : n.delete(r.id))); return n })
  return { list, rows, filters, setFilters, selected, setSelected, toggle, togglePage }
}

function Filters({ filters, setFilters }) {
  const { data: clients } = useLookup('clients', () => clientsApi.list({ limit: 100 }))
  const set = (k) => (v) => setFilters((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  return (
    <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Select label="Статус" value={filters.status} onChange={set('status')} options={STATUS} />
      <Select label="Клиент" value={filters.clientId} onChange={set('clientId')} options={[{ value: 'all', label: 'Все' }, ...(clients?.items || []).map((c) => ({ value: c.id, label: c.name }))]} />
      <DateInput label="От" value={filters.from} onChange={set('from')} />
      <DateInput label="До" value={filters.to} onChange={set('to')} />
    </div>
  )
}

const resource = (r) => (
  <span className="leading-tight"><span className="block text-[12px]">Заявка:</span><Link to="/requests" className="text-primary hover:underline">{r.resource}</Link></span>
)

function columns(nominal) {
  const base = [
    { key: 'photo', title: 'Фото', width: '40px', render: () => <Thumb /> },
    { key: 'barcode', title: 'Баркод', sortable: true, width: 'minmax(110px,1fr)' },
    { key: 'article', title: 'Артикул', sortable: true, width: 'minmax(100px,1fr)' },
  ]
  if (nominal) {
    return [...base,
      { key: 'status', title: 'Статус', width: '90px', render: (r) => <StatusPill status={r.status} /> },
      { key: 'client', title: 'Клиент', sortable: true, width: 'minmax(160px,1.4fr)' },
      { key: 'resource', title: 'Ресурс', width: 'minmax(90px,1fr)', render: resource },
      { key: 'qty', title: 'Кол.', width: '60px' },
      { key: 'date', title: 'Время', sortable: true, width: '120px', render: (r) => fmtDateTime(r.date) },
    ]
  }
  return [...base,
    { key: 'client', title: 'Клиент', sortable: true, width: 'minmax(160px,1.4fr)' },
    { key: 'cell', title: 'Ячейка', width: '80px', render: (r) => <CellPill cell={r.cell} /> },
    { key: 'status', title: 'Статус', width: '90px', render: (r) => <StatusPill status={r.status} /> },
    { key: 'box', title: 'Короб.', width: '70px', render: (r) => <span className="text-primary">{r.box}</span> },
    { key: 'resource', title: 'Ресурс', width: 'minmax(90px,1fr)', render: resource },
    { key: 'qty', title: 'Кол.', width: '50px' },
    { key: 'date', title: 'Время', sortable: true, width: '120px', render: (r) => fmtDateTime(r.date) },
  ]
}

function StockCards({ rows, selected, toggle }) {
  const cols = columns(false)
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
      {rows.map((r) => (
        <div key={r.id} className={cn('relative rounded-xl bg-white p-3 text-xs', selected.has(r.id) && 'ring-2 ring-primary/40')}>
          <div className="absolute right-3 top-3"><Checkbox checked={selected.has(r.id)} onChange={(on) => toggle(r.id, on)} label="Выбрать" /></div>
          <dl className="space-y-1.5">
            {cols.map((c) => (
              <div key={c.key} className="grid grid-cols-[64px_1fr] items-center gap-2">
                <dt className="text-muted">{c.title}</dt>
                <dd>{c.render ? c.render(r) : r[c.key]}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  )
}

export default function Stock() {
  const navigate = useNavigate()
  const s = useStock(false)
  const [view, setView] = useState('table')
  const [transfer, setTransfer] = useState(false)
  const [form, setForm] = useState({ cell: '', box: '' })
  const [errors, setErrors] = useState({})

  const move = useApiMutation(stockApi.transfer, {
    invalidate: [keys.stock],
    success: (d) => `Перенесено продуктов: ${d.moved}`,
    onSuccess: () => { setTransfer(false); s.setSelected(new Set()) },
    onError: (e) => setErrors(e.errors || {}),
  })

  const submitTransfer = (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.cell.trim()) errs.cell = 'Укажите ячейку'
    if (!form.box.trim()) errs.box = 'Укажите номер коробки'
    setErrors(errs)
    if (!Object.keys(errs).length) move.mutate({ ...form, ids: [...s.selected] })
  }

  const allOnPage = s.rows.length > 0 && s.rows.every((r) => s.selected.has(r.id))

  return (
    <>
      <PageHeader title="Склад">
        <SearchInput value={s.list.search} onChange={s.list.setSearch} placeholder="Баркод, артикул, клиент, ресурс, короб" className="w-full lg:w-[260px]" />
        <Button variant="orange" onClick={() => navigate('acceptance')}>Номинальная приемка</Button>
        <Button variant="green" disabled={!s.selected.size} onClick={() => { setForm({ cell: '', box: '' }); setErrors({}); setTransfer(true) }}>Перенести в ячейку</Button>
        <Button variant="yellow" onClick={() => navigate('/settings/boxes')}>Коробки</Button>
        <Button onClick={() => navigate('/settings/warehouses')}>Список складов</Button>
      </PageHeader>

      <div className="mb-4 flex items-center justify-between">
        <PageSize value={s.list.limit} onChange={s.list.setLimit} />
        <ViewToggle value={view} onChange={setView} />
      </div>
      <Filters filters={s.filters} setFilters={s.setFilters} />
      <p className="mb-3 text-[13px]">Выбрано продуктов: <span className="text-primary">{s.selected.size}</span>
        {s.selected.size > 0 && <button className="ml-2 text-muted hover:text-ink" onClick={() => s.setSelected(new Set())}>сбросить</button>}
      </p>

      {view === 'table' ? (
        <DataTable
          loading={s.list.isLoading}
          rows={s.rows}
          sort={s.list.sort}
          onSort={s.list.toggleSort}
          leading={{
            header: <Checkbox label="Выбрать все" checked={allOnPage} onChange={s.togglePage} />,
            cell: (r) => <Checkbox label="Выбрать" checked={s.selected.has(r.id)} onChange={(on) => s.toggle(r.id, on)} />,
          }}
          columns={columns(false)}
        />
      ) : (
        <StockCards rows={s.rows} selected={s.selected} toggle={s.toggle} />
      )}
      <Pagination page={s.list.page} pages={s.list.data?.pages} onChange={s.list.setPage} />

      <Modal open={transfer} onClose={() => setTransfer(false)} title="Перенос в ячейку">
        <form onSubmit={submitTransfer} noValidate className="space-y-3">
          <p className="text-[13px] text-muted">Выбрано продуктов: {s.selected.size}</p>
          <Input label="Ячейка" required autoFocus value={form.cell} error={errors.cell} onChange={(e) => setForm((f) => ({ ...f, cell: e.target.value }))} />
          <Input label="Номер коробки" required value={form.box} error={errors.box} onChange={(e) => setForm((f) => ({ ...f, box: e.target.value }))} />
          <ModalActions onCancel={() => setTransfer(false)} loading={move.isPending} submitText="Перенести" />
        </form>
      </Modal>
    </>
  )
}

export function Acceptance() {
  const s = useStock(true)
  const accept = useApiMutation(stockApi.accept, {
    invalidate: [keys.stock],
    success: (d) => `Принято продуктов: ${d.accepted}`,
    onSuccess: () => s.setSelected(new Set()),
  })
  const allOnPage = s.rows.length > 0 && s.rows.every((r) => s.selected.has(r.id))
  return (
    <>
      <PageHeader title="Номинальная приемка">
        <SearchInput value={s.list.search} onChange={s.list.setSearch} placeholder="Баркод, артикул, ресурс" className="w-full md:w-[240px]" />
        <BackButton to="/warehouse" />
        <Button disabled={!s.selected.size} loading={accept.isPending} onClick={() => accept.mutate([...s.selected])}>Принять ({s.selected.size})</Button>
      </PageHeader>
      <div className="mb-4"><PageSize value={s.list.limit} onChange={s.list.setLimit} /></div>
      <Filters filters={s.filters} setFilters={s.setFilters} />
      <p className="mb-3 text-[13px]">Выбрано продуктов: <span className="text-primary">{s.selected.size}</span></p>
      <DataTable
        loading={s.list.isLoading}
        rows={s.rows}
        sort={s.list.sort}
        onSort={s.list.toggleSort}
        leading={{
          header: <Checkbox label="Выбрать все" checked={allOnPage} onChange={s.togglePage} />,
          cell: (r) => <Checkbox label="Выбрать" checked={s.selected.has(r.id)} onChange={(on) => s.toggle(r.id, on)} />,
        }}
        columns={columns(true)}
      />
      <Pagination page={s.list.page} pages={s.list.data?.pages} onChange={s.list.setPage} />
    </>
  )
}
