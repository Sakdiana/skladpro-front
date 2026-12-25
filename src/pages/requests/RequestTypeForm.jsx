import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { requestTypesApi } from '@/api'
import { keys, useApiMutation } from '@/hooks/queries'
import { Button } from '@/components/ui/Button'
import { BackButton, Card, PageHeader, PageLoader } from '@/components/ui/Page'
import { Toggle } from '@/components/ui/Toggle'
import { cn } from '@/lib/utils'


export default function RequestTypeForm() {
  const { id } = useParams()
  const { data: type, isLoading } = useQuery({ queryKey: [...keys.requestTypes, 'item', id], queryFn: () => requestTypesApi.get(id) })
  const [fields, setFields] = useState([])
  useEffect(() => { if (type) setFields(type.fields) }, [type])
  const save = useApiMutation(() => requestTypesApi.saveFields(id, fields), { invalidate: [keys.requestTypes], success: 'Форма сохранена' })

  if (isLoading || !type) return <PageLoader />
  const upd = (i, patch) => setFields((l) => l.map((f, j) => (j === i ? { ...f, ...patch } : f)))

  return (
    <>
      <PageHeader title={`${type.name} - Форма`}>
        <BackButton to="/requests/types" />
        <Button onClick={() => save.mutate()} loading={save.isPending} className="min-w-[110px]">Сохранить</Button>
      </PageHeader>
      <Card title="Поля формы">
        <p className="-mt-1 mb-3 text-[13px] text-muted">Включено полей: {fields.filter((f) => f.enabled).length} из {fields.length}</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {fields.map((f, i) => (
            <div key={f.key} className={cn('flex flex-col rounded-lg bg-page p-3', f.enabled && 'ring-1 ring-primary')}>
              <div className="mb-2 flex items-start justify-between gap-2">
                <span className="text-[13px] font-semibold">{f.label}</span>
                <Toggle label={f.label} checked={f.enabled} onChange={(v) => upd(i, { enabled: v })} />
              </div>
              <div className="mb-2 space-y-1 text-[12px]">
                {[['required', 'Обязательное поле'], ['filter', 'Фильтр'], ...(/^Поставка/.test(f.label) ? [['crossDock', 'Cross-dock поставка']] : [])].map(([k, l]) => (
                  <label key={k} className="flex items-center gap-1.5">
                    <input type="checkbox" className="h-3.5 w-3.5 accent-primary" checked={!!f[k]} onChange={(e) => upd(i, { [k]: e.target.checked })} /> {l}
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </>
  )
}
