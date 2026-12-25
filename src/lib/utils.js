export const cn = (...c) => c.filter(Boolean).join(' ')

/** Число из строки с запятой или пробелами («1 200,50»); всё нечисловое — 0 */
export const toNumber = (v) => {
  const n = typeof v === 'number' ? v : Number(String(v ?? '').replace(/[\s\u00a0]/g, '').replace(',', '.'))
  return Number.isFinite(n) ? n : 0
}

export const money = (v) =>
  toNumber(v).toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/ /g, ' ')

export const fileToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result)
    r.onerror = reject
    r.readAsDataURL(file)
  })

export const initials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
