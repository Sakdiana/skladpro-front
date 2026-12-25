import { CheckSquare, Eye, Layers, Lock, Package, Pencil, Share2, ShieldAlert, Trash2, TriangleAlert, UserRound } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { clientsApi } from '@/api'
import { keys, useApiMutation, usePagedList } from '@/hooks/queries'
import { Button, IconButton } from '@/components/ui/Button'
import { Select, Textarea } from '@/components/ui/Field'
import { ConfirmDialog, Modal, ModalActions } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/Page'
import { DataTable, PageSize, Pagination, SearchInput } from '@/components/ui/Table'
import { PasswordInput } from '@/pages/account/Profile'

const ok = <CheckSquare className="h-4 w-4 fill-success text-white" />
const warn = <ShieldAlert className="h-4 w-4 fill-warning text-white" />

function MessageModal({ open, onClose }) {
  const navigate = useNavigate()
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const send = useApiMutation(clientsApi.sendMessage, {
    invalidate: [keys.messages],
    success: (d) => `Сообщение отправлено (${d.recipients} клиентам)`,
    onSuccess: () => { setText(''); onClose() },
  })
  return (
    <Modal open={open} onClose={onClose} title="Отправить сообщение" className="max-w-[480px]">
      <form onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return setError('Введите текст сообщения'); send.mutate(text.trim()) }}>
        <Textarea label="Сообщение для всех клиентов" rows={4} value={text} error={error} onChange={(e) => { setText(e.target.value); setError('') }} autoFocus />
        <p className="mt-3 flex items-start gap-2 text-[13px]">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 fill-warning text-white" />
          Данное сообщение будет отправлено всем клиентам, у которых имеется привязка к телеграм боту
        </p>
        <div className="mt-4 flex justify-center gap-2.5">
          <Button type="button" variant="green" onClick={() => navigate('/clients/messages')}>История сообщений</Button>
          <Button type="submit" className="min-w-[100px]" loading={send.isPending}>Отправить</Button>
        </div>
      </form>
    </Modal>
  )
}

function PartnersModal({ client, clients, onClose }) {
  const [partner, setPartner] = useState(client?.partners?.[0] ?? '')
  const save = useApiMutation((p) => clientsApi.setPartners(client.id, p ? [Number(p)] : []), {
    invalidate: [keys.clients], success: 'Партнёры сохранены', onSuccess: onClose,
  })
  return (
    <Modal open={!!client} onClose={onClose} title="Партнёры клиента">
      <form onSubmit={(e) => { e.preventDefault(); save.mutate(partner) }}>
        <Select value={partner} onChange={(e) => setPartner(e.target.value)} placeholder="Выбрать" options={clients.filter((c) => c.id !== client?.id).map((c) => ({ value: c.id, label: c.name }))} />
        <ModalActions onCancel={onClose} loading={save.isPending} />
      </form>
    </Modal>
  )
}

function PasswordModal({ client, onClose }) {
  const [form, setForm] = useState({ password: '', passwordConfirm: '' })
  const [errors, setErrors] = useState({})
  const save = useApiMutation((f) => clientsApi.changePassword(client.id, f), {
    success: 'Пароль клиента изменён', onSuccess: onClose, onError: (e) => setErrors(e.errors || {}),
  })
  const submit = (e) => {
    e.preventDefault()
    const errs = {}
    if (form.password.length < 6) errs.password = 'Минимум 6 символов'
    if (form.password !== form.passwordConfirm) errs.passwordConfirm = 'Пароли не совпадают'
    setErrors(errs)
    if (!Object.keys(errs).length) save.mutate(form)
  }
  const field = (k) => ({ value: form[k], error: errors[k], onChange: (e) => setForm((f) => ({ ...f, [k]: e.target.value })) })
  return (
    <Modal open={!!client} onClose={onClose} title="Сменить пароль клиента">
      <form onSubmit={submit} noValidate className="space-y-3">
        <PasswordInput label="Новый пароль" required autoFocus {...field('password')} />
        <PasswordInput label="Подтверждение пароля" required {...field('passwordConfirm')} />
        <ModalActions onCancel={onClose} loading={save.isPending} submitText="Сменить пароль" />
      </form>
    </Modal>
  )
}

export default function ClientsList() {
  const navigate = useNavigate()
  const list = usePagedList(keys.clients, clientsApi.list)
  const [message, setMessage] = useState(false)
  const [partnersOf, setPartnersOf] = useState(null)
  const [passwordOf, setPasswordOf] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const remove = useApiMutation(clientsApi.remove, { invalidate: [keys.clients], success: 'Клиент удалён', onSuccess: () => setToDelete(null) })
  const rows = list.data?.items || []

  return (
    <>
      <PageHeader title="Клиенты">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Поиск по наименованию, телефону" className="w-full md:w-[260px]" />
        <Button variant="green" onClick={() => setMessage(true)}>Отправить сообщение</Button>
        <Button onClick={() => navigate('new')} className="min-w-[84px]">Создать</Button>
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <PageSize value={list.limit} onChange={list.setLimit} />
        <div className="flex gap-2">
          <Button variant="white" size="sm" onClick={() => navigate('characteristics')}>Характеристики</Button>
          <Button variant="white" size="sm" onClick={() => navigate('categories')}>Категории</Button>
        </div>
      </div>
      <DataTable
        loading={list.isLoading}
        rows={rows}
        sort={list.sort}
        onSort={list.toggleSort}
        columns={[
          { key: 'name', title: 'Наименование', sortable: true, width: 'minmax(200px,1.5fr)', render: (r) => <button className="text-left hover:text-primary" onClick={() => navigate(String(r.id))}>{r.name}</button> },
          { key: 'phone', title: 'Номер телефона', sortable: true },
          { key: 'int', title: 'Интеграции', render: (r) => (
            <div className="space-y-1 text-[13px]">
              <div className="grid grid-cols-[80px_auto] items-center">Wildberries: {r.wb ? ok : warn}</div>
              <div className="grid grid-cols-[80px_auto] items-center">Ozon: {r.ozon ? ok : warn}</div>
            </div>
          ) },
          { key: 'partners', title: 'Партнёры', render: (r) => r.partners?.length ? <span className="text-[13px]">{r.partners.map((id) => rows.find((x) => x.id === id)?.name || `#${id}`).join(', ')}</span> : <span className="text-muted">—</span> },
        ]}
        actions={(r) => (
          <>
            <IconButton tone="orange" title="Партнёры" onClick={() => setPartnersOf(r)}><UserRound className="h-4 w-4" /></IconButton>
            <IconButton tone="orange" title="Сменить пароль" onClick={() => setPasswordOf(r)}><Lock className="h-4 w-4" /></IconButton>
            <IconButton tone="orange" title="Продукты" onClick={() => navigate(`${r.id}/products`)}><Package className="h-4 w-4" /></IconButton>
            <IconButton tone="green" title="Интеграции" onClick={() => navigate(`${r.id}/integrations`)}><Layers className="h-4 w-4" /></IconButton>
            <IconButton tone="primary" title="Привязка продуктов" onClick={() => navigate(`${r.id}/products/link`)}><Share2 className="h-4 w-4" /></IconButton>
            <IconButton tone="primary" title="Просмотр" onClick={() => navigate(String(r.id))}><Eye className="h-4 w-4" /></IconButton>
            <IconButton tone="primary" title="Редактировать" onClick={() => navigate(`${r.id}/edit`)}><Pencil className="h-4 w-4" /></IconButton>
            <IconButton title="Удалить" onClick={() => setToDelete(r)}><Trash2 className="h-4 w-4" /></IconButton>
          </>
        )}
      />
      <Pagination page={list.page} pages={list.data?.pages} onChange={list.setPage} />

      <MessageModal open={message} onClose={() => setMessage(false)} />
      {partnersOf && <PartnersModal client={partnersOf} clients={rows} onClose={() => setPartnersOf(null)} />}
      {passwordOf && <PasswordModal client={passwordOf} onClose={() => setPasswordOf(null)} />}
      <ConfirmDialog open={!!toDelete} onClose={() => setToDelete(null)} title="Удалить клиента?" text={toDelete?.name} loading={remove.isPending} onConfirm={() => remove.mutate(toDelete.id)} />
    </>
  )
}
