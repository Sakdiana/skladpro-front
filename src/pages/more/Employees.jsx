import { Pencil, Trash2, UserRound } from 'lucide-react'
import { useState } from 'react'
import { employeesApi } from '@/api'
import { keys, useApiMutation, usePagedList } from '@/hooks/queries'
import { Button, IconButton } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Field'
import { ConfirmDialog, Modal, ModalActions } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/Page'
import { DataTable, PageSize, Pagination, SearchInput } from '@/components/ui/Table'
import { PasswordInput } from '@/pages/account/Profile'
import { cn } from '@/lib/utils'
import { req, useFormModal } from './useFormModal'

export const ROLES = ['Водитель', 'Сотрудник', 'Кладовщик', 'Менеджер', 'Администратор']
export const DEPARTMENTS = ['Тех. персонал', 'Склад', 'Логистика', 'Офис']
const inv = [keys.employees, ['lookup', 'employees']]

export default function Employees() {
  const [filters, setFilters] = useState({ role: 'all', department: 'all' })
  const list = usePagedList(keys.employees, employeesApi.list, { filters })
  const m = useFormModal({ firstName: '', lastName: '', phone: '', email: '', role: '', department: '', password: '', active: true })
  const [toDelete, setToDelete] = useState(null)
  const [viewing, setViewing] = useState(null)

  const save = useApiMutation((f) => (m.isEdit ? employeesApi.update(m.row.id, f) : employeesApi.create(f)), {
    invalidate: inv, success: m.isEdit ? 'Сотрудник сохранён' : 'Сотрудник добавлен', onSuccess: m.close, onError: (e) => m.setErrors(e.errors || {}),
  })
  const remove = useApiMutation(employeesApi.remove, { invalidate: inv, success: 'Сотрудник удалён', onSuccess: () => setToDelete(null) })
  const toggleActive = useApiMutation((r) => employeesApi.update(r.id, { ...r, active: !r.active }), { invalidate: inv })

  const submit = (e) => {
    e.preventDefault()
    const ok = m.check({
      firstName: req('Введите имя'), lastName: req('Введите фамилию'),
      phone: (v) => (/^\d{10,15}$/.test(v) ? '' : '10–15 цифр'),
      email: (v) => (!v || /^\S+@\S+\.\S+$/.test(v) ? '' : 'Некорректная почта'),
      role: req('Выберите роль'), department: req('Выберите отдел'),
      password: (v) => (m.isEdit || v.length >= 6 ? '' : 'Минимум 6 символов'),
    })
    if (ok) save.mutate(m.form)
  }
  const all = (arr) => [{ value: 'all', label: 'Все' }, ...arr]

  return (
    <>
      <PageHeader title="Сотрудники">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Поиск по имени, телефону" className="w-full md:w-[240px]" />
        <Button onClick={() => m.open()} className="min-w-[84px]">Создать</Button>
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <PageSize value={list.limit} onChange={list.setLimit} />
        <Select className="w-[180px]" label="Роль" value={filters.role} onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value }))} options={all(ROLES)} />
        <Select className="w-[180px]" label="Отдел" value={filters.department} onChange={(e) => setFilters((f) => ({ ...f, department: e.target.value }))} options={all(DEPARTMENTS)} />
      </div>
      <DataTable
        loading={list.isLoading}
        rows={list.data?.items}
        sort={list.sort}
        onSort={list.toggleSort}
        columns={[
          { key: 'name', title: 'Имя', sortable: true },
          { key: 'phone', title: 'Телефон' },
          { key: 'role', title: 'Роли', sortable: true },
          { key: 'department', title: 'Отдел', sortable: true },
          { key: 'active', title: 'Статус', render: (r) => (
            <button onClick={() => toggleActive.mutate(r)} className={cn('rounded-md px-2 py-0.5 text-[12px] font-semibold text-white', r.active ? 'bg-success' : 'bg-muted')}>{r.active ? 'Активен' : 'Отключён'}</button>
          ) },
        ]}
        actions={(r) => (
          <>
            <IconButton tone="green" title="Карточка" onClick={() => setViewing(r)}><UserRound className="h-4 w-4" /></IconButton>
            <IconButton tone="primary" title="Редактировать" onClick={() => m.open(r)}><Pencil className="h-4 w-4" /></IconButton>
            <IconButton title="Удалить" onClick={() => setToDelete(r)}><Trash2 className="h-4 w-4" /></IconButton>
          </>
        )}
      />
      <Pagination page={list.page} pages={list.data?.pages} onChange={list.setPage} />

      <Modal open={m.isOpen} onClose={m.close} title={m.isEdit ? 'Редактировать сотрудника' : 'Новый сотрудник'} className="max-w-[520px]">
        <form onSubmit={submit} noValidate className="grid gap-3 sm:grid-cols-2">
          <Input label="Имя" required autoFocus {...m.field('firstName')} />
          <Input label="Фамилия" required {...m.field('lastName')} />
          <Input label="Телефон" required inputMode="numeric" {...m.field('phone')} />
          <Input label="Эл. почта" type="email" {...m.field('email')} />
          <Select label="Роль" required placeholder="Выбрать" options={ROLES} {...m.field('role')} />
          <Select label="Отдел" required placeholder="Выбрать" options={DEPARTMENTS} {...m.field('department')} />
          {!m.isEdit && <PasswordInput className="sm:col-span-2" label="Пароль для входа" required {...m.field('password')} />}
          <div className="sm:col-span-2"><ModalActions onCancel={m.close} loading={save.isPending} /></div>
        </form>
      </Modal>

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing?.name}>
        {viewing && (
          <dl className="divide-y divide-line text-xs">
            {[['Телефон', viewing.phone], ['Эл. почта', viewing.email], ['Роль', viewing.role], ['Отдел', viewing.department], ['Статус', viewing.active ? 'Активен' : 'Отключён']].map(([k, v]) => (
              <div key={k} className="grid grid-cols-[100px_1fr] py-2"><dt className="font-semibold">{k}</dt><dd>{v || '—'}</dd></div>
            ))}
          </dl>
        )}
      </Modal>
      <ConfirmDialog open={!!toDelete} onClose={() => setToDelete(null)} title="Удалить сотрудника?" text={toDelete?.name} loading={remove.isPending} onConfirm={() => remove.mutate(toDelete.id)} />
    </>
  )
}
