import { LayoutGrid, Shirt, Footprints, Table2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Label } from './Field'

export function ViewToggle({ value, onChange, options = [['table', Table2], ['cards', LayoutGrid]] }) {
  return (
    <div className="flex gap-1.5">
      {options.map(([k, Icon]) => (
        <button
          key={k}
          type="button"
          onClick={() => onChange(k)}
          className={cn('flex h-9 w-9 items-center justify-center rounded-lg transition', value === k ? 'bg-ink text-white' : 'bg-white hover:bg-primary-soft')}
          aria-label={k}
          aria-pressed={value === k}
        >
          <Icon className="h-4 w-4" />
        </button>
      ))}
    </div>
  )
}

export function DateInput({ label, value, onChange, className }) {
  return (
    <div className={className}>
      {label && <Label>{label}</Label>}
      <input
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full rounded-lg border border-line bg-white px-3 text-[14px] outline-none focus:border-primary"
      />
    </div>
  )
}

export function StatusPill({ status }) {
  const map = {
    arrival: ['Прибытие', 'bg-success'],
    departure: ['Отбытие', 'bg-warning'],
  }
  const [label, tone] = map[status] || [status, 'bg-primary']
  return <span className={cn('inline-flex h-5 min-w-[72px] items-center justify-center rounded-md px-2 text-[12px] font-semibold text-white', tone)}>{label}</span>
}

export function CellPill({ cell }) {
  if (!cell || cell === '-') return <span>-</span>
  return <span className="inline-flex h-5 min-w-[60px] items-center justify-center rounded-md bg-[#f2b63d] px-2 text-[12px] font-semibold text-white">{cell}</span>
}

export function Thumb({ kind = 'cloth', src }) {
  const Icon = kind === 'shoe' ? Footprints : Shirt
  return (
    <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-md bg-page">
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : <Icon className="h-4 w-4" />}
    </span>
  )
}

export const fmtDateTime = (iso) =>
  iso ? new Date(iso).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '') : ''
export const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString('ru-RU') : '')
