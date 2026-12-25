import { useQuery } from '@tanstack/react-query'
import { CalendarCheck, CheckSquare, ChevronLeft, ChevronRight, Clock, PackageOpen, Plus, Trash2, Truck, UserRound } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { calendarApi, lookupsApi } from '@/api'
import { keys, useApiMutation, useLookup } from '@/hooks/queries'
import { Button } from '@/components/ui/Button'
import { Input, Textarea } from '@/components/ui/Field'
import { ConfirmDialog, Modal } from '@/components/ui/Modal'
import { Card, PageHeader } from '@/components/ui/Page'
import { Skeleton } from '@/components/ui/Skeleton'
import { cn } from '@/lib/utils'

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }
const startOfWeek = (d) => addDays(d, -((d.getDay() + 6) % 7))
const parseIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const WEEKDAYS = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс']

/** Виды записей: что именно запланировано */
const EVENT_TYPES = {
  shift: { label: 'Смена', icon: UserRound, chip: 'bg-sky-50 text-sky-700', bar: 'border-sky-500', dot: 'bg-sky-500' },
  acceptance: { label: 'Приёмка', icon: PackageOpen, chip: 'bg-success-soft text-success', bar: 'border-success', dot: 'bg-success' },
  delivery: { label: 'Доставка', icon: Truck, chip: 'bg-warning-soft text-warning', bar: 'border-warning', dot: 'bg-warning' },
  task: { label: 'Задача', icon: CheckSquare, chip: 'bg-primary-soft text-primary', bar: 'border-primary', dot: 'bg-primary' },
}
const typeOf = (e) => EVENT_TYPES[e.type] || EVENT_TYPES.shift
const ROLES = ['Сотрудник', 'Водитель', 'Кладовщик', 'Менеджер', 'Упаковщик']

function EventCard({ e, onOpen, compact }) {
  const t = typeOf(e)
  const Icon = t.icon
  if (compact) {
    return (
      <button
        type="button"
        onClick={(ev) => { ev.stopPropagation(); onOpen(e) }}
        title={[t.label, e.time, e.title, e.note].filter(Boolean).join(' · ')}
        className={cn('flex w-full items-center gap-1.5 truncate rounded px-1.5 py-0.5 text-left text-[12px] font-medium hover:brightness-95', t.chip)}
      >
        <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', t.dot)} />
        {e.time && <span className="shrink-0 tabular-nums">{e.time}</span>}
        <span className="truncate">{e.title}</span>
      </button>
    )
  }
  return (
    <button
      type="button"
      onClick={(ev) => { ev.stopPropagation(); onOpen(e) }}
      className={cn('w-full rounded-lg border-l-[3px] bg-white p-2 text-left shadow-sm ring-1 ring-line transition hover:shadow-md', t.bar)}
    >
      <div className="mb-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
        <span className={cn('inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold', t.chip)}>
          <Icon className="h-3 w-3" /> {t.label}
        </span>
        {e.time && <span className="ml-auto flex items-center gap-0.5 text-[12px] tabular-nums text-muted"><Clock className="h-3 w-3" />{e.time}</span>}
      </div>
      <div className="break-words text-[13px] font-semibold leading-snug">{e.title}</div>
      {e.subtitle && <div className="break-words text-[12px] text-muted">{e.subtitle}</div>}
      {e.note && <div className="mt-1 line-clamp-2 text-[12px] text-ink/80">{e.note}</div>}
    </button>
  )
}

const empty = (date) => ({ type: 'shift', date, time: '', title: '', subtitle: '', note: '' })

function EventModal({ value, onClose }) {
  const [form, setForm] = useState(value)
  const [errors, setErrors] = useState({})
  const [confirm, setConfirm] = useState(false)
  const { data: names = [] } = useLookup('employees', lookupsApi.employees)
  const isEdit = Boolean(value?.id)
  const opts = { invalidate: [keys.events, keys.dashboard], onError: (err) => setErrors(err?.errors || {}) }
  const save = useApiMutation((d) => (isEdit ? calendarApi.update(value.id, d) : calendarApi.create(d)), {
    ...opts, success: isEdit ? 'Запись обновлена' : 'Запись добавлена', onSuccess: onClose,
  })
  const remove = useApiMutation(() => calendarApi.remove(value.id), { ...opts, success: 'Запись удалена', onSuccess: onClose })

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const submit = (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.date) errs.date = 'Укажите дату'
    if (!form.title.trim()) errs.title = 'Укажите исполнителя'
    setErrors(errs)
    if (!Object.keys(errs).length) save.mutate(form)
  }

  return (
    <>
      <Modal open onClose={onClose} title={isEdit ? 'Запись в календаре' : 'Новая запись'} className="max-w-[480px]">
        <form onSubmit={submit} className="space-y-3">
          <div>
            <div className="mb-1.5 text-xs font-medium">Что запланировано</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {Object.entries(EVENT_TYPES).map(([k, t]) => {
                const Icon = t.icon
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, type: k }))}
                    aria-pressed={form.type === k}
                    className={cn('flex h-10 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold transition', form.type === k ? cn(t.chip, 'border-current') : 'border-line text-muted hover:bg-page')}
                  >
                    <Icon className="h-4 w-4" /> {t.label}
                  </button>
                )
              })}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Дата" required type="date" name="date" value={form.date} onChange={set('date')} error={errors.date} />
            <Input label="Время" type="time" name="time" value={form.time} onChange={set('time')} error={errors.time} />
          </div>
          <Input label="Исполнитель" required name="title" list="cal-names" placeholder="Например, Азизбек Умаров" value={form.title} onChange={set('title')} error={errors.title} autoFocus={!isEdit} />
          <datalist id="cal-names">{names.map((n) => <option key={n} value={n} />)}</datalist>
          <Input label="Должность" name="subtitle" list="cal-roles" placeholder="Сотрудник, водитель…" value={form.subtitle} onChange={set('subtitle')} />
          <datalist id="cal-roles">{ROLES.map((n) => <option key={n} value={n} />)}</datalist>
          <Textarea label="Комментарий" name="note" placeholder="Например, приёмка 3 коробок от ИП Петрова" value={form.note} onChange={set('note')} error={errors.note} />
          <div className="flex items-center gap-2.5 pt-2">
            {isEdit && (
              <Button type="button" variant="ghost" className="px-3 text-danger hover:text-danger" onClick={() => setConfirm(true)}>
                <Trash2 className="h-4 w-4" /> Удалить
              </Button>
            )}
            <div className="ml-auto flex gap-2.5">
              <Button type="button" variant="soft" onClick={onClose}>Отменить</Button>
              <Button type="submit" loading={save.isPending}>Сохранить</Button>
            </div>
          </div>
        </form>
      </Modal>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} onConfirm={() => remove.mutate()} loading={remove.isPending} title="Удалить запись?" />
    </>
  )
}

export default function Calendar() {
  const [mode, setMode] = useState(() => (window.innerWidth < 768 ? 'list' : 'week'))
  const [anchor, setAnchor] = useState(() => new Date())
  const [hidden, setHidden] = useState([])
  const [editing, setEditing] = useState(null)
  const [flashId, setFlashId] = useState(0)
  const [flashing, setFlashing] = useState(false)
  const todayRef = useRef(null)
  const today = iso(new Date())

  const days = useMemo(() => {
    if (mode === 'week') {
      const s = startOfWeek(anchor)
      return Array.from({ length: 7 }, (_, i) => addDays(s, i))
    }
    const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1)
    if (mode === 'list') {
      const n = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate()
      return Array.from({ length: n }, (_, i) => addDays(first, i))
    }
    const s = startOfWeek(first)
    return Array.from({ length: 42 }, (_, i) => addDays(s, i))
  }, [mode, anchor])

  const from = iso(days[0])
  const to = iso(days[days.length - 1])
  const { data: events = [], isLoading } = useQuery({ queryKey: [...keys.events, from, to], queryFn: () => calendarApi.events({ from, to }) })
  const visible = events.filter((e) => !hidden.includes(e.type || 'shift'))
  const byDay = (d) => visible.filter((e) => e.date === iso(d))
  const counts = Object.fromEntries(Object.keys(EVENT_TYPES).map((k) => [k, events.filter((e) => (e.type || 'shift') === k).length]))

  const shift = (dir) => setAnchor((a) => (mode === 'week' ? addDays(a, dir * 7) : new Date(a.getFullYear(), a.getMonth() + dir, 1)))
  const goToday = () => { setAnchor(new Date()); setFlashing(false); setFlashId((n) => n + 1) }
  const showsToday = today >= from && today <= to

  // «Сегодня»: прокрутить к текущему дню и коротко подсветить его, даже если период уже открыт
  useEffect(() => {
    if (!flashId) return
    const a = setTimeout(() => {
      setFlashing(true)
      todayRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
    }, 30)
    const b = setTimeout(() => setFlashing(false), 1300)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, [flashId])

  const title = mode === 'week'
    ? `${days[0].getDate()} ${days[0].getMonth() !== days[6].getMonth() ? days[0].toLocaleDateString('ru-RU', { month: 'short' }) : ''} – ${days[6].toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).replace(' г.', '')}`
    : anchor.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' }).replace(' г.', '')

  const create = (date = showsToday ? today : from) => setEditing(empty(date))
  const todayCls = (d) => iso(d) === today && cn('bg-primary-soft/50', flashing && 'animate-today')
  const refFor = (d) => (iso(d) === today ? todayRef : undefined)

  return (
    <>
      <PageHeader title="Календарь">
        <Button onClick={() => create()}><Plus className="h-4 w-4" /> Добавить запись</Button>
      </PageHeader>

      <Card>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            <button onClick={() => shift(-1)} aria-label="Назад" className="flex h-9 w-9 items-center justify-center rounded-lg border border-line hover:bg-page"><ChevronLeft className="h-4 w-4" /></button>
            <button onClick={() => shift(1)} aria-label="Вперёд" className="flex h-9 w-9 items-center justify-center rounded-lg border border-line hover:bg-page"><ChevronRight className="h-4 w-4" /></button>
          </div>
          <Button variant="white" size="sm" className="h-9" onClick={goToday} title="Перейти к сегодняшнему дню">
            <CalendarCheck className="h-4 w-4" /> Сегодня
          </Button>
          <span className="ml-1 text-[15px] font-semibold">{cap(title)}</span>
          <div className="ml-auto flex rounded-lg bg-primary-soft p-0.5">
            {[['week', 'Неделя'], ['month', 'Месяц'], ['list', 'Список']].map(([k, l]) => (
              <button key={k} onClick={() => setMode(k)} className={cn('h-8 min-w-[80px] rounded-md px-3 text-xs font-semibold transition', mode === k ? 'bg-primary text-white shadow-sm' : 'text-primary')}>{l}</button>
            ))}
          </div>
        </div>

        {/* Легенда и фильтр по видам */}
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {Object.entries(EVENT_TYPES).map(([k, t]) => {
            const off = hidden.includes(k)
            return (
              <button
                key={k}
                type="button"
                onClick={() => setHidden((h) => (off ? h.filter((x) => x !== k) : [...h, k]))}
                aria-pressed={!off}
                title={off ? 'Показать' : 'Скрыть'}
                className={cn('inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition', off ? 'bg-page text-muted line-through' : t.chip)}
              >
                <span className={cn('h-2 w-2 rounded-full', off ? 'bg-muted/50' : t.dot)} /> {t.label}
                <span className="tabular-nums opacity-70">{counts[k]}</span>
              </button>
            )
          })}
          <span className="ml-auto text-xs text-muted">Нажмите на день, чтобы добавить запись</span>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-7 gap-2">{Array.from({ length: 7 }, (_, i) => <Skeleton key={i} className="h-60 rounded-lg" />)}</div>
        ) : mode === 'week' ? (
          <div className="overflow-x-auto scrollbar-thin">
            <div className="grid min-w-[760px] grid-cols-7 overflow-hidden rounded-lg border border-line">
              {days.map((d) => {
                const isToday = iso(d) === today
                return (
                  <div key={iso(d)} ref={refFor(d)} className={cn('group flex min-h-[380px] flex-col border-l border-line first:border-l-0', todayCls(d))}>
                    <div className="flex items-center justify-center gap-1.5 border-b border-line py-2 text-[13px]">
                      <span className="text-muted">{WEEKDAYS[(d.getDay() + 6) % 7]}</span>
                      <span className={cn('flex h-7 min-w-7 items-center justify-center rounded-full px-1 font-semibold', isToday && 'bg-primary text-white')}>{d.getDate()}</span>
                    </div>
                    <div className="flex flex-1 cursor-pointer flex-col gap-2 p-1.5" onClick={() => create(iso(d))}>
                      {byDay(d).map((e) => <EventCard key={e.id} e={e} onOpen={setEditing} />)}
                      <span className="mt-auto flex items-center justify-center gap-1 rounded-lg py-1.5 text-[12px] font-medium text-primary opacity-0 transition group-hover:opacity-100 max-md:opacity-60">
                        <Plus className="h-3.5 w-3.5" /> Добавить
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ) : mode === 'month' ? (
          <div className="overflow-x-auto scrollbar-thin">
            <div className="min-w-[700px] overflow-hidden rounded-lg border border-line">
              <div className="grid grid-cols-7 border-b border-line bg-page/60">
                {WEEKDAYS.map((w) => <div key={w} className="py-2 text-center text-[13px] font-semibold">{w}</div>)}
              </div>
              <div className="grid grid-cols-7">
                {days.map((d, i) => {
                  const other = d.getMonth() !== anchor.getMonth()
                  const ev = byDay(d)
                  const isToday = iso(d) === today
                  return (
                    <div
                      key={iso(d)}
                      ref={refFor(d)}
                      onClick={() => create(iso(d))}
                      className={cn('group min-h-[110px] cursor-pointer border-line p-1.5 transition hover:bg-page/60', i % 7 && 'border-l', i >= 7 && 'border-t', todayCls(d))}
                    >
                      <div className="mb-1 flex items-center justify-between">
                        <Plus className="h-3.5 w-3.5 text-primary opacity-0 transition group-hover:opacity-100" />
                        <span className={cn('flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-[13px]', other && 'text-muted/50', isToday && 'bg-primary font-semibold text-white')}>{d.getDate()}</span>
                      </div>
                      <div className="space-y-1">
                        {ev.slice(0, 3).map((e) => <EventCard key={e.id} e={e} onOpen={setEditing} compact />)}
                        {ev.length > 3 && (
                          <button
                            type="button"
                            onClick={(x) => { x.stopPropagation(); setAnchor(d); setMode('week') }}
                            className="w-full rounded px-1.5 text-left text-[12px] font-semibold text-primary hover:underline"
                          >
                            ещё {ev.length - 3}
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        ) : (
          <ListView days={days} byDay={byDay} today={today} todayCls={todayCls} refFor={refFor} onOpen={setEditing} onCreate={create} />
        )}
      </Card>

      {editing && <EventModal key={editing.id || editing.date} value={editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function ListView({ days, byDay, today, todayCls, refFor, onOpen, onCreate }) {
  const withEvents = days.filter((d) => byDay(d).length || iso(d) === today)
  if (!days.some((d) => byDay(d).length)) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-line py-12 text-center">
        <CalendarCheck className="h-8 w-8 text-muted" />
        <div className="text-[14px] text-muted">В этом месяце записей нет</div>
        <Button size="sm" onClick={() => onCreate()}><Plus className="h-4 w-4" /> Добавить запись</Button>
      </div>
    )
  }
  return (
    <div className="space-y-3">
      {withEvents.map((d) => {
        const ev = byDay(d)
        const isToday = iso(d) === today
        return (
          <div key={iso(d)} ref={refFor(d)} className={cn('rounded-lg border border-line p-3', todayCls(d))}>
            <div className="mb-2 flex items-center gap-2">
              <span className="text-[14px] font-semibold">{cap(parseIso(iso(d)).toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'long' }))}</span>
              {isToday && <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-white">Сегодня</span>}
              <button type="button" onClick={() => onCreate(iso(d))} className="ml-auto flex items-center gap-1 text-[12px] font-semibold text-primary hover:underline">
                <Plus className="h-3.5 w-3.5" /> Добавить
              </button>
            </div>
            {ev.length ? (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{ev.map((e) => <EventCard key={e.id} e={e} onOpen={onOpen} />)}</div>
            ) : (
              <div className="text-[13px] text-muted">На сегодня записей нет</div>
            )}
          </div>
        )
      })}
    </div>
  )
}
