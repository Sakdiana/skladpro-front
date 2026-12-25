import { cn } from '@/lib/utils'

/** Мерцающая заготовка вместо содержимого, пока грузятся данные */
export function Skeleton({ className, dark = false }) {
  return <div aria-hidden="true" className={cn('rounded-md', dark ? 'skeleton-dark' : 'skeleton', className)} />
}

/** Строки таблицы в виде заготовок (сетка как у DataTable) */
export function TableSkeleton({ rows = 6, cols = 5, grid }) {
  const template = grid || `repeat(${cols}, minmax(120px, 1fr))`
  return (
    <div className="space-y-2" aria-busy="true" aria-label="Загрузка">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="grid min-h-[48px] items-center gap-3 rounded-lg bg-white px-3 py-2" style={{ gridTemplateColumns: template }}>
          {Array.from({ length: cols }, (_, j) => (
            <Skeleton key={j} className={cn('h-3.5', j === 0 ? 'w-4/5' : j % 2 ? 'w-3/5' : 'w-2/3')} />
          ))}
        </div>
      ))}
    </div>
  )
}

/** Заготовка страницы: заголовок, кнопки, карточки и таблица */
export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Загрузка страницы">
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Skeleton className="h-7 w-44" />
        <div className="ml-auto flex gap-2">
          <Skeleton className="h-9 w-52 rounded-lg" />
          <Skeleton className="h-9 w-28 rounded-lg" />
        </div>
      </div>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-3 rounded-xl bg-white p-4">
            <Skeleton className="h-10 w-10 rounded-lg" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-5 w-1/3" />
            </div>
          </div>
        ))}
      </div>
      <div className="mb-3 flex gap-2">
        <Skeleton className="h-9 w-20 rounded-lg" />
        <Skeleton className="ml-auto h-9 w-32 rounded-lg" />
      </div>
      <TableSkeleton rows={7} cols={5} />
    </div>
  )
}

/** Заготовка всего приложения: меню, шапка и страница (первая загрузка сайта) */
export function AppSkeleton() {
  return (
    <div className="flex min-h-screen" aria-busy="true" aria-label="Загрузка">
      <aside className="hidden h-screen w-[200px] shrink-0 flex-col gap-3 bg-sidebar px-4 pt-6 lg:flex">
        <Skeleton dark className="mx-auto mb-6 h-12 w-16 rounded-xl" />
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="flex items-center gap-2.5 py-1">
            <Skeleton dark className="h-4 w-4 rounded" />
            <Skeleton dark className={cn('h-3', i % 3 === 0 ? 'w-24' : i % 3 === 1 ? 'w-16' : 'w-20')} />
          </div>
        ))}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-[60px] items-center gap-3 bg-white px-4 md:h-[64px] md:px-5">
          <Skeleton className="h-9 w-9 rounded-full" />
          <div className="space-y-1.5">
            <Skeleton className="h-2.5 w-20" />
            <Skeleton className="h-3.5 w-32" />
          </div>
          <div className="ml-auto flex gap-2">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-8 w-8 rounded-full" />)}
          </div>
        </div>
        <main className="flex-1 px-3 py-4 md:px-5 md:py-6">
          <PageSkeleton />
        </main>
      </div>
    </div>
  )
}
