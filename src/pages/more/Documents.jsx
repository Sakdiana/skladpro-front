import { useQuery } from '@tanstack/react-query'
import { Pencil, Printer, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { clientsApi, documentsApi } from '@/api'
import { keys, useApiMutation, usePagedList } from '@/hooks/queries'
import { Button, IconButton } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Field'
import { ConfirmDialog, Modal, ModalActions } from '@/components/ui/Modal'
import { BackButton, PageHeader } from '@/components/ui/Page'
import { DataTable, PageSize, Pagination, SearchInput } from '@/components/ui/Table'
import { fmtDate } from '@/components/ui/Extra'
import { useToast } from '@/components/ui/Toast'
import { cn, money } from '@/lib/utils'
import { req, useFormModal } from './useFormModal'

const TYPES = ['Счёт', 'Акт', 'Накладная', 'Договор']

export default function Documents() {
  const navigate = useNavigate()
  const list = usePagedList(keys.documents, documentsApi.clients)
  return (
    <>
      <PageHeader title="Документы">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Клиент, телефон" className="w-full md:w-[240px]" />
      </PageHeader>
      <div className="mb-4"><PageSize value={list.limit} onChange={list.setLimit} /></div>
      <DataTable
        loading={list.isLoading}
        rows={list.data?.items}
        sort={list.sort}
        onSort={list.toggleSort}
        columns={[
          { key: 'name', title: 'Клиент', sortable: true, width: 'minmax(220px,1.5fr)' },
          { key: 'phone', title: 'Номер телефона' },
          { key: 'documents', title: 'Документов', sortable: true },
        ]}
        actions={(r) => (
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="green" size="sm" className="min-w-[110px]" onClick={() => navigate(String(r.id))}>Документы</Button>
            <Button size="sm" className="min-w-[110px]" onClick={() => navigate(`${r.id}?tab=invoices`)}>
              Реестр счёта {r.unpaid > 0 && <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-badge px-1 text-[11px]">{r.unpaid}</span>}
            </Button>
          </div>
        )}
      />
      <Pagination page={list.page} pages={list.data?.pages} onChange={list.setPage} />
    </>
  )
}

function printDoc(doc, client) {
  const w = window.open('', '_blank', 'width=720,height=900')
  if (!w) return false
  w.document.write(`<!doctype html><html><head><title>${doc.type} №${doc.number}</title><style>
    body{font-family:Arial,sans-serif;padding:32px;color:#1e1d2b} h1{font-size:20px} table{width:100%;border-collapse:collapse;margin-top:16px}
    td{border:1px solid #ccc;padding:8px;font-size:13px}</style></head><body>
    <h1>${doc.type} № ${doc.number} от ${new Date(doc.date).toLocaleDateString('ru-RU')}</h1>
    <table><tr><td>Клиент</td><td>${client?.name || ''}</td></tr><tr><td>ИНН</td><td>${client?.inn || ''}</td></tr>
    <tr><td>Сумма</td><td>${Number(doc.amount).toLocaleString('ru-RU')} ₽</td></tr></table>
    <script>window.onload=()=>window.print()</script></body></html>`)
  w.document.close()
  return true
}

export function ClientDocuments() {
  const { id } = useParams()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'invoices' ? 'invoices' : 'all'
  const { data: client } = useQuery({ queryKey: [...keys.clients, 'item', id], queryFn: () => clientsApi.get(id) })
  const list = usePagedList([...keys.documents, id], (p) => documentsApi.byClient(id, p), { filters: tab === 'invoices' ? { type: 'Счёт' } : {} })
  const m = useFormModal({ type: 'Счёт', number: '', date: new Date().toISOString().slice(0, 10), amount: '' })
  const [toDelete, setToDelete] = useState(null)

  const save = useApiMutation((f) => (m.isEdit ? documentsApi.update(m.row.id, { ...f, clientId: id }) : documentsApi.create({ ...f, clientId: id })), {
    invalidate: [keys.documents], success: 'Документ сохранён', onSuccess: m.close,
  })
  const paid = useApiMutation(documentsApi.togglePaid, { invalidate: [keys.documents], success: (d) => (d.status === 'paid' ? 'Счёт отмечен оплаченным' : 'Отметка об оплате снята') })
  const remove = useApiMutation(documentsApi.remove, { invalidate: [keys.documents], success: 'Документ удалён', onSuccess: () => setToDelete(null) })

  const submit = (e) => {
    e.preventDefault()
    if (m.check({ type: req(), number: req('Введите номер'), date: req('Укажите дату'), amount: (v) => (v === '' || !isNaN(Number(String(v).replace(',', '.'))) ? '' : 'Число') })) save.mutate(m.form)
  }
  const rows = list.data?.items || []
  const total = rows.filter((r) => r.type === 'Счёт' && r.status === 'unpaid').reduce((s, r) => s + r.amount, 0)

  return (
    <>
      <PageHeader title={`${tab === 'invoices' ? 'Реестр счетов' : 'Документы'} - ${client?.name || ''}`}>
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Номер документа" className="w-full md:w-[200px]" />
        <BackButton to="/documents" />
        <Button onClick={() => m.open(tab === 'invoices' ? { type: 'Счёт' } : null)} className="min-w-[84px]">Создать</Button>
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {[['all', 'Все документы'], ['invoices', 'Реестр счетов']].map(([k, l]) => (
          <button key={k} onClick={() => setParams(k === 'all' ? {} : { tab: k })} className={cn('h-9 rounded-lg px-4 text-xs font-semibold', tab === k ? 'bg-primary text-white' : 'bg-white text-primary')}>{l}</button>
        ))}
        <PageSize value={list.limit} onChange={list.setLimit} />
        {tab === 'invoices' && <span className="ml-auto text-xs">Не оплачено на странице: <b>{money(total)} ₽</b></span>}
      </div>
      <DataTable
        loading={list.isLoading}
        rows={rows}
        sort={list.sort}
        onSort={list.toggleSort}
        columns={[
          { key: 'type', title: 'Тип', sortable: true },
          { key: 'number', title: 'Номер', sortable: true },
          { key: 'date', title: 'Дата', sortable: true, render: (r) => fmtDate(r.date) },
          { key: 'amount', title: 'Сумма', sortable: true, render: (r) => `${money(r.amount)} ₽` },
          { key: 'status', title: 'Статус', render: (r) => r.type === 'Счёт' ? (
            <button onClick={() => paid.mutate(r.id)} className={cn('rounded-md px-2 py-0.5 text-[12px] font-semibold text-white', r.status === 'paid' ? 'bg-success' : 'bg-warning')}>
              {r.status === 'paid' ? 'Оплачен' : 'Не оплачен'}
            </button>
          ) : <span className="text-muted">Сформирован</span> },
        ]}
        actions={(r) => (
          <>
            <IconButton tone="orange" title="Печать" onClick={() => !printDoc(r, client) && toast.error('Разрешите всплывающие окна')}><Printer className="h-4 w-4" /></IconButton>
            <IconButton tone="primary" title="Редактировать" onClick={() => m.open(r)}><Pencil className="h-4 w-4" /></IconButton>
            <IconButton title="Удалить" onClick={() => setToDelete(r)}><Trash2 className="h-4 w-4" /></IconButton>
          </>
        )}
      />
      <Pagination page={list.page} pages={list.data?.pages} onChange={list.setPage} />

      <Modal open={m.isOpen} onClose={m.close} title={m.isEdit ? 'Редактировать документ' : 'Новый документ'}>
        <form onSubmit={submit} noValidate className="grid gap-3 sm:grid-cols-2">
          <Select label="Тип" required options={TYPES} {...m.field('type')} />
          <Input label="Номер" required {...m.field('number')} />
          <Input label="Дата" required type="date" {...m.field('date')} />
          <Input label="Сумма, ₽" inputMode="decimal" {...m.field('amount')} />
          <div className="sm:col-span-2"><ModalActions onCancel={m.close} loading={save.isPending} /></div>
        </form>
      </Modal>
      <ConfirmDialog open={!!toDelete} onClose={() => setToDelete(null)} title="Удалить документ?" text={`${toDelete?.type} №${toDelete?.number}`} loading={remove.isPending} onConfirm={() => remove.mutate(toDelete.id)} />
    </>
  )
}
