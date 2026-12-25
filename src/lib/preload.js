// Фоновая подгрузка страниц меню после входа: переход по меню без задержки,
// даже когда сайт открыт с медленного хостинга
const PAGES = [
  () => import('@/pages/Dashboard'),
  () => import('@/pages/Calendar'),
  () => import('@/pages/warehouse/Stock'),
  () => import('@/pages/Fbs'),
  () => import('@/pages/requests/RequestsList'),
  () => import('@/pages/clients/ClientsList'),
  () => import('@/pages/more/Documents'),
  () => import('@/pages/more/Employees'),
  () => import('@/pages/more/Crm'),
  () => import('@/pages/more/Dbs'),
  () => import('@/pages/settings/SettingsIndex'),
]

let started = false
export function preloadPages() {
  if (started) return
  started = true
  const run = () => PAGES.forEach((load) => load().catch(() => {}))
  if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 3000 })
  else setTimeout(run, 1500)
}
