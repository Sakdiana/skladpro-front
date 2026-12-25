import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { warehousesApi } from '@/api'
import { keys, useApiMutation } from '@/hooks/queries'
import { Button } from '@/components/ui/Button'
import { Input, Textarea } from '@/components/ui/Field'
import { BackButton, Card, PageHeader, PageLoader } from '@/components/ui/Page'

const empty = { name: '', address: '', comment: '' }

export default function WarehouseForm() {
  const { id } = useParams()
  const isEdit = !!id
  const navigate = useNavigate()
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState({})

  const { data, isLoading } = useQuery({ queryKey: [...keys.warehouses, 'item', id], queryFn: () => warehousesApi.get(id), enabled: isEdit })
  useEffect(() => { if (data) setForm({ ...empty, ...data }) }, [data])

  const save = useApiMutation((f) => (isEdit ? warehousesApi.update(id, f) : warehousesApi.create(f)), {
    invalidate: [keys.warehouses],
    success: isEdit ? 'Склад сохранён' : 'Склад создан',
    onSuccess: () => navigate('/settings/warehouses'),
    onError: (e) => setErrors(e.errors || {}),
  })

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const submit = (e) => {
    e.preventDefault()
    if (!form.name.trim()) return setErrors({ name: 'Введите наименование склада' })
    setErrors({})
    save.mutate(form)
  }

  if (isEdit && isLoading) return <PageLoader />
  return (
    <>
      <PageHeader title={isEdit ? 'Редактировать склад' : 'Создать склад'}>
        <BackButton to="/settings/warehouses" />
      </PageHeader>
      <Card>
        <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
          <Input label="Наименование" required name="name" value={form.name} onChange={set('name')} error={errors.name} />
          <Input label="Адрес" name="address" value={form.address} onChange={set('address')} />
          <Textarea label="Комментарий" name="comment" value={form.comment} onChange={set('comment')} className="md:col-span-2" />
          <div className="flex gap-2.5 md:col-span-2">
            <Button type="button" variant="soft" className="min-w-[88px]" onClick={() => navigate('/settings/warehouses')}>Отменить</Button>
            <Button type="submit" className="min-w-[94px]" loading={save.isPending}>Сохранить</Button>
          </div>
        </form>
      </Card>
    </>
  )
}
