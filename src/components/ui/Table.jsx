import { ArrowDownUp, ArrowDown, ArrowUp, ChevronDown, ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { Skeleton } from './Skeleton'
import { cn } from '@/lib/utils'

/**
 * Таблица в стиле макета: строки — белые скруглённые карточки.
 * columns: [{ key, title, sortable, render(row), className, width }]
 */
export function DataTable({ columns, rows = [], loading, sort, onSort, actions, empty = 'В таблице отсутствуют данные', leading, rowKey = 'id' }) {
  const grid = [leading && '44px', ...columns.map((c) => c.width || 'minmax(140px,1fr)'), actions && 'auto'].filter(Boolean).join(' ')
  return (
    <div className="overflow-x-auto scrollbar-thin pb-1">
      <div className="min-w-[640px]">
        <div className="grid items-center gap-3 px-3 pb-2 text-xs text-muted" style={{ gridTemplateColumns: grid }}>
          {leading && <div className="pl-1">{leading.header}</div>}
          {columns.map((c) => (
            <div key={c.key} className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={!c.sortable}
                onClick={() => c.sortable && onSort?.(c.key)}
                className={cn('flex items-center gap-1 text-left', c.sortable && 'hover:text-ink disabled:cursor-default')}
              >
                {c.title}
              </button>
              {c.sortable && <SortIcon active={sort?.field === c.key} order={sort?.order} onClick={() => onSort?.(c.key)} />}
            </div>
          ))}
          {actions && <div />}
        </div>

        <div className="relative space-y-2">
          {loading && rows.length === 0 &&
            Array.from({ length: 6 }, (_, i) => (
              <div key={`sk${i}`} aria-hidden="true" className="grid min-h-[48px] items-center gap-3 rounded-lg bg-white px-3 py-2" style={{ gridTemplateColumns: grid }}>
                {leading && <Skeleton className="ml-1 h-4 w-4 rounded" />}
                {columns.map((c, j) => <Skeleton key={c.key} className={cn('h-3.5', j % 2 ? 'w-3/5' : 'w-4/5')} />)}
                {actions && <Skeleton className="h-4 w-16" />}
              </div>
            ))}
          {!loading && rows.length === 0 && (
            <div className="flex h-12 items-center justify-center rounded-lg bg-white text-xs font-medium">{empty}</div>
          )}
          {rows.map((row) => (
            <div
              key={row[rowKey]}
              className="grid min-h-[48px] items-center gap-3 rounded-lg bg-white px-3 py-2 text-[14px] transition hover:shadow-sm"
              style={{ gridTemplateColumns: grid }}
            >
              {leading && <div className="pl-1">{leading.cell(row)}</div>}
              {columns.map((c) => (
                <div key={c.key} className={cn('min-w-0', c.className)}>{c.render ? c.render(row) : row[c.key]}</div>
              ))}
              {actions && <div className="flex items-center justify-end gap-0.5">{actions(row)}</div>}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function SortIcon({ active, order, onClick }) {
  const Icon = !active ? ArrowDownUp : order === 'asc' ? ArrowUp : ArrowDown
  return (
    <button type="button" onClick={onClick} className={cn('mr-2 shrink-0', active ? 'text-primary' : 'text-muted hover:text-ink')} aria-label="Сортировать">
      <Icon className="h-3.5 w-3.5" />
    </button>
  )
}

export function Pagination({ page, pages, onChange }) {
  if (!pages || pages <= 1) return null
  const items = []
  const add = (p) => items.push(p)
  const near = [page - 1, page, page + 1].filter((p) => p > 1 && p < pages)
  add(1)
  if (near[0] > 2) add('…l')
  near.forEach(add)
  if (near.length && near[near.length - 1] < pages - 1) add('…r')
  if (!near.length && pages > 2) add('…')
  add(pages)

  const btn = 'flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-semibold transition'
  return (
    <nav className="mt-4 flex items-center justify-center gap-2">
      <button className={cn(btn, 'text-ink disabled:opacity-30')} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Назад">
        <ChevronLeft className="h-4 w-4" />
      </button>
      {items.map((p) =>
        typeof p === 'number' ? (
          <button key={p} onClick={() => onChange(p)} className={cn(btn, p === page ? 'bg-primary text-white' : 'bg-white text-primary hover:bg-primary-soft')}>
            {p}
          </button>
        ) : (
          <span key={p} className={cn(btn, 'bg-white text-primary')}>...</span>
        ),
      )}
      <button className={cn(btn, 'text-ink disabled:opacity-30')} disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Вперёд">
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  )
}

export function PageSize({ value, onChange, options = [10, 20, 50] }) {
  return (
    <div className="relative inline-block">
      <select
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-9 w-[86px] appearance-none rounded-lg border border-line bg-white pl-3 pr-8 text-xs outline-none focus:border-primary"
        aria-label="Строк на странице"
      >
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2" />
    </div>
  )
}

export function SearchInput({ value, onChange, placeholder = 'Поиск по названию', className }) {
  return (
    <div className={cn('relative', className)}>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        type="search"
        className="h-10 w-full rounded-lg border border-line bg-white pl-3 pr-9 text-xs outline-none placeholder:text-muted/70 focus:border-primary"
      />
      <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
    </div>
  )
}
