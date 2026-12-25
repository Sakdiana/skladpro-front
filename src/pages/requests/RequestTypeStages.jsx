import { useQuery } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, Settings, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { lookupsApi, requestTypesApi } from '@/api'
import { keys, useApiMutation, useLookup } from '@/hooks/queries'
import { Button, IconButton } from '@/components/ui/Button'
import { Input, Label, Select, Textarea } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { BackButton, PageHeader, PageLoader } from '@/components/ui/Page'
import { DataTable } from '@/components/ui/Table'

function StageModal({ stage, onChange, onClose }) {
  const { data: employees } = useLookup('employees', lookupsApi.employees)
  const set = (k) => (e) => onChange({ ...stage, [k]: e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e })
  return (
    <Modal open onClose={onClose} title={stage.name}>
      <div className="space-y-3">
        <h4 className="text-xs font-bold">Настройка этапа</h4>
        {[['notify', 'Оповещение клиента'], ['timer', 'Таймер этапа'], ['assign', 'Назначение исполнителя работ'], ['inherit', 'Унаследовать исполнителя работ с предыдущего этапа']].map(([k, l]) => (
          <label key={k} className="flex items-center gap-2 text-[13px]">
            <input type="checkbox" className="h-4 w-4 accent-primary" checked={!!stage[k]} onChange={set(k)} /> {l}
          </label>
        ))}
        <Select label="Исполнитель" placeholder="Выбрать" value={stage.executor} onChange={set('executor')} options={employees || []} disabled={!stage.assign || stage.inherit} />
        <div>
          <Label>Длительность этапа</Label>
          <div className="flex gap-2">
            <Input className="flex-1" inputMode="numeric" value={stage.duration} onChange={(e) => onChange({ ...stage, duration: e.target.value.replace(/\D/g, '') })} disabled={!stage.timer} />
            <Select className="w-[100px]" value={stage.unit} onChange={set('unit')} options={[{ value: 'min', label: 'Минут' }, { value: 'hour', label: 'Часов' }, { value: 'day', label: 'Дней' }]} />
          </div>
        </div>
        <Textarea label="Описание" value={stage.description} onChange={set('description')} />
        <div className="flex justify-center pt-1"><Button variant="soft" className="min-w-[110px]" onClick={onClose}>Закрыть</Button></div>
      </div>
    </Modal>
  )
}

export default function RequestTypeStages() {
  const { id } = useParams()
  const { data: type, isLoading } = useQuery({ queryKey: [...keys.requestTypes, 'item', id], queryFn: () => requestTypesApi.get(id) })
  const { data: options } = useLookup('stages', lookupsApi.stageOptions)
  const [stages, setStages] = useState([])
  const [editing, setEditing] = useState(null) // index
  const [adding, setAdding] = useState(false)
  const [newStage, setNewStage] = useState('')

  useEffect(() => { if (type) setStages(type.stages) }, [type])
  const save = useApiMutation(() => requestTypesApi.saveStages(id, stages), { invalidate: [keys.requestTypes], success: 'Этапы сохранены' })

  if (isLoading || !type) return <PageLoader />
  const move = (i, d) => setStages((l) => {
    const j = i + d
    if (j < 0 || j >= l.length) return l
    const n = [...l];
    [n[i], n[j]] = [n[j], n[i]]
    return n
  })
  const rows = stages.map((s, i) => ({ ...s, idx: i }))

  return (
    <>
      <PageHeader title={`Этапы типа - ${type.name}`}>
        <BackButton to="/requests/types" />
        <Button variant="green" onClick={() => { setNewStage(''); setAdding(true) }}>Добавить</Button>
        <Button onClick={() => save.mutate()} loading={save.isPending} className="min-w-[110px]">Сохранить</Button>
      </PageHeader>
      <DataTable
        rows={rows}
        rowKey="idx"
        empty="Этапов пока нет — нажмите «Добавить»"
        columns={[
          { key: 'order', title: 'Порядок', width: '140px', render: (r) => (
            <div className="flex items-center gap-2">
              <span className="w-4">{r.idx + 1}</span>
              <button className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-white disabled:opacity-40" disabled={r.idx === stages.length - 1} onClick={() => move(r.idx, 1)} aria-label="Ниже"><ArrowDown className="h-3.5 w-3.5" /></button>
              <button className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-white disabled:opacity-40" disabled={r.idx === 0} onClick={() => move(r.idx, -1)} aria-label="Выше"><ArrowUp className="h-3.5 w-3.5" /></button>
            </div>
          ) },
          { key: 'name', title: 'Название', width: 'minmax(200px,2fr)' },
        ]}
        actions={(r) => (
          <>
            <IconButton tone="orange" title="Настройка этапа" onClick={() => setEditing(r.idx)}><Settings className="h-4 w-4 text-[#f2b63d]" /></IconButton>
            <IconButton title="Удалить" onClick={() => setStages((l) => l.filter((_, j) => j !== r.idx))}><Trash2 className="h-4 w-4" /></IconButton>
          </>
        )}
      />
      {editing !== null && stages[editing] && (
        <StageModal stage={stages[editing]} onChange={(s) => setStages((l) => l.map((x, j) => (j === editing ? s : x)))} onClose={() => setEditing(null)} />
      )}
      <Modal open={adding} onClose={() => setAdding(false)} title="Добавить">
        <form onSubmit={(e) => {
          e.preventDefault()
          if (!newStage) return
          setStages((l) => [...l, { id: Date.now(), name: newStage, notify: false, timer: false, assign: false, inherit: false, executor: '', duration: '', unit: 'min', description: '' }])
          setAdding(false)
        }}>
          <Select placeholder="Выбрать" value={newStage} onChange={(e) => setNewStage(e.target.value)} options={(options || []).filter((o) => !stages.some((s) => s.name === o))} />
          <div className="mt-5 flex justify-center gap-2.5">
            <Button type="button" variant="soft" className="min-w-[100px]" onClick={() => setAdding(false)}>Закрыть</Button>
            <Button type="submit" className="min-w-[100px]" disabled={!newStage}>Добавить</Button>
          </div>
        </form>
      </Modal>
    </>
  )
}
