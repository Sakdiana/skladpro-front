// Мок-адаптер для axios: эмулирует REST API, пока нет PHP-бэкенда.
// Данные хранятся в localStorage, поэтому изменения переживают перезагрузку.
import { AxiosError } from 'axios'
import { createSeed, dashboard, catalog } from './seed'
import { createSeed2, EMPLOYEES, STAGE_OPTIONS } from './seed2'

const STORAGE_KEY = 'skladpro-mock-db-v1'

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const data = { ...createSeed(), ...createSeed2(), ...JSON.parse(raw) }
      // миграция: старое название программы из прошлых версий
      if (data.settings?.programName === 'Full Express') data.settings.programName = 'SkladPro'
      return data
    }
  } catch {
    /* повреждённые данные — пересоздаём */
  }
  return { ...createSeed(), ...createSeed2() }
}

let db = load()
const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(db))

export function resetMockDb() {
  db = { ...createSeed(), ...createSeed2() }
  save()
}

class HttpError extends Error {
  constructor(status, message, errors) {
    super(message)
    this.status = status
    this.errors = errors
  }
}

const nextId = (arr) => arr.reduce((m, x) => Math.max(m, x.id), 0) + 1

function paginate(arr, query, searchFields = ['name']) {
  const page = Math.max(1, Number(query.page) || 1)
  const limit = Math.max(1, Number(query.limit) || 10)
  let rows = [...arr]
  const s = String(query.search || '').trim().toLowerCase()
  if (s) rows = rows.filter((r) => searchFields.some((f) => String(r[f] ?? '').toLowerCase().includes(s)))
  const reserved = ['page', 'limit', 'search', 'sort', 'order', 'from', 'to']
  for (const [k, v] of Object.entries(query)) {
    if (reserved.includes(k) || v === undefined || v === '' || v === 'all') continue
    if (k.endsWith('Like')) {
      const f = k.slice(0, -4)
      rows = rows.filter((r) => String(r[f] ?? '').toLowerCase().includes(String(v).toLowerCase()))
    } else rows = rows.filter((r) => String(r[k]) === String(v))
  }
  if (query.from) rows = rows.filter((r) => String(r.date).slice(0, 10) >= query.from)
  if (query.to) rows = rows.filter((r) => String(r.date).slice(0, 10) <= query.to)
  if (query.sort) {
    const dir = query.order === 'desc' ? -1 : 1
    rows.sort((a, b) => {
      const x = a[query.sort]
      const y = b[query.sort]
      if (typeof x === 'number' && typeof y === 'number') return (x - y) * dir
      return String(x ?? '').localeCompare(String(y ?? ''), 'ru') * dir
    })
  }
  const total = rows.length
  return {
    items: rows.slice((page - 1) * limit, page * limit),
    total,
    page,
    limit,
    pages: Math.max(1, Math.ceil(total / limit)),
  }
}

function required(body, fields) {
  const errors = {}
  for (const [key, label] of Object.entries(fields)) {
    const v = body?.[key]
    if (v === undefined || v === null || String(v).trim() === '') errors[key] = `Поле «${label}» обязательно`
  }
  if (Object.keys(errors).length) throw new HttpError(422, 'Проверьте заполнение формы', errors)
}

function findOr404(arr, id) {
  const item = arr.find((x) => x.id === Number(id))
  if (!item) throw new HttpError(404, 'Запись не найдена')
  return item
}

const boxCount = (b) => b.items.reduce((s, i) => s + Number(i.qty || 0), 0)
const boxRow = (b) => ({ id: b.id, number: b.number, cell: b.cell, count: boxCount(b), generated: b.generated })

// Универсальный CRUD для простых сущностей
function crud(name, { search, rules, normalize = (x) => x }) {
  return [
    ['GET', `/${name}`, ({ query }) => paginate(db[name], query, search)],
    ['GET', `/${name}/:id`, ({ params }) => findOr404(db[name], params.id)],
    ['POST', `/${name}`, ({ body }) => {
      required(body, rules)
      const item = { ...normalize(body), id: nextId(db[name]) }
      db[name].unshift(item)
      return item
    }],
    ['PUT', `/${name}/:id`, ({ params, body }) => {
      required(body, rules)
      const item = findOr404(db[name], params.id)
      Object.assign(item, normalize(body), { id: item.id })
      return item
    }],
    ['DELETE', `/${name}/:id`, ({ params }) => {
      findOr404(db[name], params.id)
      db[name] = db[name].filter((x) => x.id !== Number(params.id))
      return { ok: true }
    }],
  ]
}

const num = (v) => (v === '' || v == null ? 0 : Number(String(v).replace(',', '.')) || 0)

const routes = [
  ...extraRoutes(),
  // Профиль и настройки
  ['GET', '/me', () => { const { password, ...p } = db.profile; return p }],
  ['GET', '/settings', () => db.settings],
  ['PUT', '/settings', ({ body }) => {
    required(body, { programName: 'Наименование программы', archiveDays: 'Срок архивирования заявки' })
    db.settings = { ...db.settings, ...body }
    return db.settings
  }],
  ['POST', '/settings/telegram/check', ({ body }) => {
    const token = String(body?.token || '')
    if (!/^\d{6,}:[\w-]{20,}$/.test(token)) throw new HttpError(400, 'Неверный формат токена')
    const name = db.settings.programName.replace(/\s+/g, '')
    return { name, username: `@${name}_bot` }
  }],

  ['GET', '/dashboard', () => dashboard],

  // Склады
  ...crud('warehouses', {
    search: ['name', 'address'],
    rules: { name: 'Наименование' },
  }),

  // Компании
  ['PUT', '/companies/:id/main', ({ params }) => {
    const c = findOr404(db.companies, params.id)
    db.companies.forEach((x) => { x.main = x.id === c.id })
    return c
  }],
  ...crud('companies', {
    search: ['name', 'inn'],
    rules: {
      country: 'Страна', currency: 'Валюта', orgType: 'Тип организации', name: 'Наименование',
      invoiceStart: 'Номер начала счёта', actStart: 'Номер начала акта',
    },
    normalize: (b) => ({ ...b, main: db.companies.length === 0 ? true : !!b.main }),
  }),

  // Услуги и товары
  ...crud('services', {
    search: ['name'],
    rules: { name: 'Вид услуги', price: 'Цена' },
    normalize: (b) => ({ name: b.name, price: num(b.price), cost: num(b.cost) }),
  }),
  ['POST', '/products/:id/quantity', ({ params, body }) => {
    const p = findOr404(db.products, params.id)
    required(body, { quantity: 'Количество' })
    p.quantity += Math.trunc(num(body.quantity))
    return p
  }],
  ...crud('products', {
    search: ['name'],
    rules: { name: 'Название' },
    normalize: (b) => ({
      name: b.name, price: num(b.price), cost: num(b.cost),
      height: num(b.height), width: num(b.width), length: num(b.length),
      ...(b.quantity !== undefined ? { quantity: Math.trunc(num(b.quantity)) } : {}),
    }),
  }),

  // Коробки
  ['GET', '/boxes', ({ query }) => {
    const res = paginate(db.boxes.map(boxRow), query, ['number'])
    return res
  }],
  ['POST', '/boxes', ({ body }) => {
    required(body, { count: 'Количество' })
    const count = Math.min(500, Math.max(1, Math.trunc(num(body.count))))
    const last = db.boxes.reduce((m, b) => Math.max(m, Number(b.number.slice(3))), 4894)
    const created = Array.from({ length: count }, (_, i) => ({
      id: nextId(db.boxes) + i,
      number: `SK_${String(last + 1 + i).padStart(10, '0')}`,
      cell: '-',
      closed: false,
      generated: false,
      items: [],
    }))
    db.boxes.unshift(...created.reverse())
    return { created: created.length }
  }],
  ['GET', '/boxes/by-number/:number', ({ params }) => {
    const b = db.boxes.find((x) => x.number.toLowerCase() === decodeURIComponent(params.number).trim().toLowerCase())
    if (!b) throw new HttpError(404, 'Коробка с таким номером не найдена')
    return boxRow(b)
  }],
  ['POST', '/boxes/generate', ({ body }) => {
    const ids = body?.ids || []
    db.boxes.forEach((b) => { if (ids.includes(b.id)) b.generated = true })
    return { generated: ids.length }
  }],
  ['GET', '/boxes/:id', ({ params }) => findOr404(db.boxes, params.id)],
  ['PUT', '/boxes/:id', ({ params, body }) => {
    const b = findOr404(db.boxes, params.id)
    b.items = (body.items || []).map((i) => ({ ...i, qty: Math.max(0, Math.trunc(num(i.qty))) }))
    b.closed = !!body.close
    return b
  }],
  ['DELETE', '/boxes/:id', ({ params }) => {
    findOr404(db.boxes, params.id)
    db.boxes = db.boxes.filter((x) => x.id !== Number(params.id))
    return { ok: true }
  }],
  ['GET', '/catalog/:barcode', ({ params }) => {
    const item = catalog.find((c) => c.barcode === params.barcode.trim())
    if (!item) throw new HttpError(404, 'Товар с таким баркодом не найден')
    return item
  }],

  // Шаблон этикетки
  ['GET', '/label-template', () => db.labelTemplate],
  ['PUT', '/label-template', ({ body }) => {
    required(body, { width: 'Ширина этикетки', height: 'Высота этикетки' })
    db.labelTemplate = { ...db.labelTemplate, ...body, width: num(body.width), height: num(body.height) }
    return db.labelTemplate
  }],
].map(([method, path, handler]) => {
  const keys = []
  const re = new RegExp('^' + path.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)' }) + '/?$')
  return { method, re, keys, handler }
})

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export async function mockAdapter(config) {
  if (import.meta.env.MODE !== 'test') await sleep(200 + Math.random() * 200)
  const method = (config.method || 'get').toUpperCase()
  const url = '/' + String(config.url || '').replace(/^https?:\/\/[^/]+/, '').replace(/^\/?(api\/)?/, '').split('?')[0]
  let body = config.data
  if (typeof body === 'string' && body) {
    try { body = JSON.parse(body) } catch { /* не JSON */ }
  }

  const respond = (status, data) => ({ data, status, statusText: String(status), headers: {}, config, request: {} })

  const hasToken = !!(config.headers?.Authorization || config.headers?.get?.('Authorization'))
  if (!hasToken && url !== '/auth/login') {
    const response = respond(401, { message: 'Требуется авторизация', errors: {} })
    throw new AxiosError('Требуется авторизация', AxiosError.ERR_BAD_REQUEST, config, null, response)
  }

  for (const r of routes) {
    if (r.method !== method) continue
    const m = url.match(r.re)
    if (!m) continue
    const params = Object.fromEntries(r.keys.map((k, i) => [k, m[i + 1]]))
    try {
      const data = structuredClone(r.handler({ params, query: config.params || {}, body }))
      if (method !== 'GET') save()
      return respond(method === 'POST' ? 201 : 200, data)
    } catch (e) {
      const status = e.status || 500
      const response = respond(status, { message: e.message, errors: e.errors })
      throw new AxiosError(e.message, status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST, config, null, response)
    }
  }
  const response = respond(404, { message: `Маршрут ${method} ${url} не найден` })
  throw new AxiosError(response.data.message, AxiosError.ERR_BAD_REQUEST, config, null, response)
}

// ---------- Склад, клиенты, центр заявок, уведомления ----------
function extraRoutes() {
  const authRoutes = [
    ['POST', '/auth/login', ({ body }) => {
      required(body, { email: 'Эл. почта', password: 'Пароль' })
      const ok = body.email.trim().toLowerCase() === String(db.profile.email || 'admin@example.com').toLowerCase() && body.password === (db.profile.password || 'password')
      if (!ok) throw new HttpError(422, 'Неверная почта или пароль', { email: 'Неверная почта или пароль' })
      return { token: `mock-${Math.random().toString(36).slice(2)}`, user: db.profile }
    }],
    ['POST', '/auth/logout', () => ({ ok: true })],
  ]

  const byClient = (name) => ({ params, query }) =>
    paginate(db[name].filter((x) => x.clientId === Number(params.id)), query, ['name', 'article', 'barcode', 'category'])

  return [
    ...authRoutes,
    ['PUT', '/me', ({ body }) => {
      required(body, { firstName: 'Имя', lastName: 'Фамилия', email: 'Эл. почта', phone: 'Номер телефона' })
      const { password, passwordConfirm, ...rest } = body
      if (password && password !== passwordConfirm) throw new HttpError(422, 'Пароли не совпадают', { passwordConfirm: 'Пароли не совпадают' })
      db.profile = { ...db.profile, ...rest, ...(password ? { password } : {}), name: `${rest.lastName} ${rest.firstName}`.trim() }
      return db.profile
    }],
    ['GET', '/events', ({ query }) => db.events
      .filter((e) => (!query.from || e.date >= query.from) && (!query.to || e.date <= query.to) && (!query.type || (e.type || 'shift') === query.type))
      .map((e) => ({ type: 'shift', time: '', note: '', ...e }))
      .sort((x, y) => (x.date + x.time).localeCompare(y.date + y.time))],
    ...crud('events', {
      rules: { date: 'Дата', title: 'Исполнитель' },
      normalize: (b) => {
        if (b.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(b.time)) throw new HttpError(422, 'Неверное время', { time: 'Время в формате ЧЧ:ММ' })
        return {
          date: b.date, time: b.time || '', title: String(b.title).trim(), subtitle: (b.subtitle || '').trim(), note: (b.note || '').trim(),
          type: ['shift', 'acceptance', 'delivery', 'task'].includes(b.type) ? b.type : 'shift',
        }
      },
    }).filter(([m, path]) => !(m === 'GET' && path === '/events')),
    ['GET', '/employees/names', () => (db.employees?.length ? db.employees.map((e) => e.name) : EMPLOYEES)],
    ['GET', '/stage-options', () => STAGE_OPTIONS],

    // Уведомления
    ['GET', '/notifications', ({ query }) => {
      const q = { ...query }
      if (q.filter === 'unread') q.read = 'false'
      if (q.filter === 'read') q.read = 'true'
      delete q.filter
      const res = paginate([...db.notifications].sort((a, b) => b.date.localeCompare(a.date)), q, ['text'])
      return { ...res, unread: db.notifications.filter((n) => !n.read).length }
    }],
    ['PUT', '/notifications/:id/read', ({ params }) => {
      const n = findOr404(db.notifications, params.id)
      n.read = !n.read
      return n
    }],
    ['DELETE', '/notifications/:id', ({ params }) => {
      db.notifications = db.notifications.filter((x) => x.id !== Number(params.id))
      return { ok: true }
    }],

    // Склад
    ['GET', '/stock', ({ query }) => paginate(db.stock, query, ['barcode', 'article', 'client', 'resource', 'box'])],
    ['POST', '/stock/transfer', ({ body }) => {
      required(body, { cell: 'Ячейка', box: 'Номер коробки' })
      const ids = body.ids || []
      if (!ids.length) throw new HttpError(422, 'Выберите продукты для переноса')
      db.stock.forEach((x) => { if (ids.includes(x.id)) Object.assign(x, { cell: body.cell, box: body.box }) })
      return { moved: ids.length }
    }],
    ['POST', '/stock/accept', ({ body }) => {
      const ids = body.ids || []
      db.stock.forEach((x) => { if (ids.includes(x.id)) Object.assign(x, { nominal: false, status: 'arrival' }) })
      return { accepted: ids.length }
    }],

    // Клиенты
    ['GET', '/clients/messages', ({ query }) => paginate([...db.messages].sort((a, b) => b.date.localeCompare(a.date)), query, ['text'])],
    ['POST', '/clients/messages', ({ body }) => {
      required(body, { text: 'Сообщение' })
      const m = { id: nextId(db.messages), author: db.profile.name, date: new Date().toISOString(), text: body.text }
      db.messages.unshift(m)
      return { ...m, recipients: db.clients.filter((c) => c.telegram).length }
    }],
    ['PUT', '/clients/:id/partners', ({ params, body }) => {
      const c = findOr404(db.clients, params.id)
      c.partners = body.partners || []
      return c
    }],
    ['PUT', '/clients/:id/password', ({ params, body }) => {
      findOr404(db.clients, params.id)
      required(body, { password: 'Новый пароль', passwordConfirm: 'Подтверждение пароля' })
      if (body.password.length < 6) throw new HttpError(422, 'Пароль не короче 6 символов', { password: 'Минимум 6 символов' })
      if (body.password !== body.passwordConfirm) throw new HttpError(422, 'Пароли не совпадают', { passwordConfirm: 'Пароли не совпадают' })
      return { ok: true }
    }],
    ['PUT', '/clients/:id/integrations', ({ params, body }) => {
      const c = findOr404(db.clients, params.id)
      c.integrations = { ...c.integrations, ...body }
      c.wb = !!c.integrations.wbKey || c.wb
      c.ozon = !!(c.integrations.ozonKey && c.integrations.ozonClientId) || c.ozon
      return c
    }],
    ['GET', '/clients/:id/products', byClient('clientProducts')],
    ['POST', '/clients/:id/products', ({ params, body }) => {
      findOr404(db.clients, params.id)
      required(body, { name: 'Название', article: 'Артикул', category: 'Категория' })
      const sizes = body.sizes?.length ? body.sizes : [{}]
      const created = sizes.map((sz, i) => ({
        id: nextId(db.clientProducts) + i, clientId: Number(params.id), name: body.name, article: body.article, category: body.category,
        color: body.color || '', characteristics: body.characteristics || [], images: body.images || [], marketplace: 'Wildberries',
        status: 'active', qty: 0, size: sz.size || '', barcode: sz.barcode || '', weight: sz.weight || '',
        width: sz.width || '', length: sz.length || '', height: sz.height || '',
        price: num(sz.price), discountPrice: num(sz.discountPrice), fbsPrice: 0, fbsCost: 0,
      }))
      db.clientProducts.unshift(...created)
      return { created: created.length }
    }],
    ['PUT', '/clients/:id/products/bulk', ({ body }) => {
      for (const row of body.items || []) {
        const p = db.clientProducts.find((x) => x.id === row.id)
        if (p) Object.assign(p, row)
      }
      return { ok: true }
    }],
    ['POST', '/clients/:id/products/sync', ({ params }) => ({ synced: db.clientProducts.filter((x) => x.clientId === Number(params.id)).length })],
    ['GET', '/clients/:id/link-products', ({ params, query }) => {
      const q = { ...query }
      if (q.linked === 'no') q.linked = 'false'
      else if (q.linked === 'yes') q.linked = 'true'
      else delete q.linked
      return paginate(db.linkProducts.filter((x) => x.clientId === Number(params.id)), q, ['barcode', 'article'])
    }],
    ['PUT', '/link-products/:id', ({ params }) => {
      const p = findOr404(db.linkProducts, params.id)
      p.linked = !p.linked
      return p
    }],
    ['POST', '/clients/:id/link-products/auto', ({ params }) => {
      let n = 0
      db.linkProducts.forEach((x) => { if (x.clientId === Number(params.id) && !x.linked) { x.linked = true; n++ } })
      return { linked: n }
    }],
    ...crud('characteristics', { search: ['name'], rules: { name: 'Название' } }),
    ...crud('categories', { search: ['name'], rules: { name: 'Название' } }),
    ...crud('clients', {
      search: ['name', 'phone', 'inn'],
      rules: { country: 'Страна', orgType: 'Тип организации', name: 'Наименование', email: 'Эл. почта', address: 'Адрес', phone: 'Номер телефона' },
      normalize: (b) => {
        const { password, ...rest } = b
        return { partners: [], integrations: {}, wb: false, ozon: false, telegram: false, ...rest }
      },
    }),

    // Документы
    ['GET', '/documents/clients', ({ query }) => {
      const rows = db.clients.map((c) => ({
        id: c.id, name: c.name, phone: c.phone,
        documents: db.documents.filter((d) => d.clientId === c.id).length,
        unpaid: db.documents.filter((d) => d.clientId === c.id && d.type === 'Счёт' && d.status === 'unpaid').length,
      }))
      return paginate(rows, query, ['name', 'phone'])
    }],
    ['GET', '/clients/:id/documents', ({ params, query }) => paginate(db.documents.filter((d) => d.clientId === Number(params.id)), query, ['number', 'type'])],
    ['PUT', '/documents/:id/paid', ({ params }) => {
      const d = findOr404(db.documents, params.id)
      d.status = d.status === 'paid' ? 'unpaid' : 'paid'
      return d
    }],
    ...crud('documents', {
      search: ['number'], rules: { clientId: 'Клиент', type: 'Тип', number: 'Номер', date: 'Дата' },
      normalize: (b) => ({ ...b, clientId: Number(b.clientId), amount: num(b.amount), status: b.status || (b.type === 'Счёт' ? 'unpaid' : 'done') }),
    }),

    // Сотрудники, CRM, DBS
    ...crud('employees', {
      search: ['name', 'phone'], rules: { firstName: 'Имя', lastName: 'Фамилия', phone: 'Телефон', role: 'Роль', department: 'Отдел' },
      normalize: (b) => { const { password, ...r } = b; return { active: true, ...r, name: `${b.firstName} ${b.lastName}` } },
    }),
    ...crud('crmOrders', {
      search: ['customer', 'phone', 'products'], rules: { customer: 'Заказчик', status: 'Статус' },
      normalize: (b) => ({ date: new Date().toISOString(), ...b, amount: num(b.amount) }),
    }).map(([m, p, h]) => [m, p.replace('/crmOrders', '/crm-orders'), h]),
    ['GET', '/deliveries/stats', () => ({
      new: db.deliveries.filter((d) => d.status === 'new').length,
      transit: db.deliveries.filter((d) => d.status === 'transit').length,
      delivered: db.deliveries.filter((d) => d.status === 'delivered').length,
    })],
    ...crud('deliveries', {
      search: ['number', 'address', 'recipient', 'client'], rules: { clientId: 'Клиент', address: 'Адрес', date: 'Дата', status: 'Статус' },
      normalize: (b) => {
        const c = db.clients.find((x) => x.id === Number(b.clientId))
        const last = db.deliveries.reduce((m, d) => Math.max(m, Number(d.number.slice(4))), 4099)
        return { number: `DBS-${last + 1}`, ...b, clientId: Number(b.clientId), client: c?.name || '', cost: num(b.cost) }
      },
    }),

    // Центр заявок
    ['GET', '/requests', ({ query }) => {
      const res = paginate(db.requests, query, ['number'])
      return { ...res, items: res.items.map((r) => ({ ...r, type: db.requestTypes.find((t) => t.id === r.typeId)?.name || '—' })) }
    }],
    ['POST', '/requests', ({ body }) => {
      required(body, { clientId: 'Клиент', typeId: 'Тип заявки' })
      const last = db.requests.reduce((m, r) => Math.max(m, Number(r.number.slice(5))), 2994)
      const client = findOr404(db.clients, body.clientId)
      const type = findOr404(db.requestTypes, body.typeId)
      const r = {
        id: nextId(db.requests), number: `WH-R-${last + 1}`, date: new Date().toISOString(), clientId: client.id, entity: client.name,
        typeId: type.id, stage: type.stages[0]?.name || 'Новая', time: '00:00', executor: body.executor || '—', status: 'active',
      }
      db.requests.unshift(r)
      return r
    }],
    ['DELETE', '/requests/:id', ({ params }) => {
      db.requests = db.requests.filter((x) => x.id !== Number(params.id))
      return { ok: true }
    }],
    ['GET', '/request-warehouses', () => db.requestWarehouses],
    ['PUT', '/request-warehouses', ({ body }) => {
      const on = new Set(body.checked || [])
      db.requestWarehouses.forEach((w) => { w.checked = on.has(w.id) })
      return db.requestWarehouses
    }],
    ['POST', '/request-warehouses', ({ body }) => {
      required(body, { name: 'Название', marketplace: 'Маркетплейс' })
      const w = { id: nextId(db.requestWarehouses), name: body.name, marketplace: body.marketplace, checked: true }
      db.requestWarehouses.push(w)
      return w
    }],
    ['PUT', '/request-types/:id/settings', ({ params, body }) => {
      const t = findOr404(db.requestTypes, params.id)
      t.settings = { ...t.settings, ...body }
      return t
    }],
    ['PUT', '/request-types/:id/fields', ({ params, body }) => {
      const t = findOr404(db.requestTypes, params.id)
      t.fields = body.fields
      return t
    }],
    ['PUT', '/request-types/:id/stages', ({ params, body }) => {
      const t = findOr404(db.requestTypes, params.id)
      t.stages = body.stages
      return t
    }],
    ...crud('requestTypes', {
      search: ['name'],
      rules: { name: 'Название' },
      normalize: (b) => {
        const tpl = createSeed2().requestTypes[0]
        return { settings: tpl.settings, fields: tpl.fields.map((f) => ({ ...f, enabled: false })), stages: [], ...b }
      },
    }).map(([m, p, h]) => [m, p.replace('/requestTypes', '/request-types'), h]),
  ]
}
