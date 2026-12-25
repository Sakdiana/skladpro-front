import { api } from './client'

const crud = (resource) => ({
  list: (params) => api.get(`/${resource}`, { params }),
  get: (id) => api.get(`/${resource}/${id}`),
  create: (data) => api.post(`/${resource}`, data),
  update: (id, data) => api.put(`/${resource}/${id}`, data),
  remove: (id) => api.delete(`/${resource}/${id}`),
})

export const profileApi = { me: () => api.get('/me') }

export const authApi = {
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
}

export const settingsApi = {
  get: () => api.get('/settings'),
  update: (data) => api.put('/settings', data),
  checkTelegram: (token) => api.post('/settings/telegram/check', { token }),
}

export const dashboardApi = { get: () => api.get('/dashboard') }

export const warehousesApi = crud('warehouses')

export const companiesApi = {
  ...crud('companies'),
  setMain: (id) => api.put(`/companies/${id}/main`),
}

export const servicesApi = crud('services')

export const productsApi = {
  ...crud('products'),
  addQuantity: (id, quantity) => api.post(`/products/${id}/quantity`, { quantity }),
}

export const boxesApi = {
  list: (params) => api.get('/boxes', { params }),
  get: (id) => api.get(`/boxes/${id}`),
  createMany: (count) => api.post('/boxes', { count }),
  findByNumber: (number) => api.get(`/boxes/by-number/${encodeURIComponent(number)}`),
  save: (id, items, close = false) => api.put(`/boxes/${id}`, { items, close }),
  generate: (ids) => api.post('/boxes/generate', { ids }),
  remove: (id) => api.delete(`/boxes/${id}`),
  findProduct: (barcode) => api.get(`/catalog/${encodeURIComponent(barcode)}`),
}

export const labelApi = {
  get: () => api.get('/label-template'),
  update: (data) => api.put('/label-template', data),
}

// ---------- Новые разделы ----------
profileApi.update = (data) => api.put('/me', data)
export const calendarApi = {
  events: (params) => api.get('/events', { params }),
  create: (data) => api.post('/events', data),
  update: (id, data) => api.put(`/events/${id}`, data),
  remove: (id) => api.delete(`/events/${id}`),
}
export const lookupsApi = {
  employees: () => api.get('/employees/names'),
  stageOptions: () => api.get('/stage-options'),
}

export const notificationsApi = {
  list: (params) => api.get('/notifications', { params }),
  toggleRead: (id) => api.put(`/notifications/${id}/read`),
  remove: (id) => api.delete(`/notifications/${id}`),
}

export const stockApi = {
  list: (params) => api.get('/stock', { params }),
  transfer: (data) => api.post('/stock/transfer', data),
  accept: (ids) => api.post('/stock/accept', { ids }),
}

export const clientsApi = {
  ...crud('clients'),
  messages: (params) => api.get('/clients/messages', { params }),
  sendMessage: (text) => api.post('/clients/messages', { text }),
  setPartners: (id, partners) => api.put(`/clients/${id}/partners`, { partners }),
  changePassword: (id, data) => api.put(`/clients/${id}/password`, data),
  saveIntegrations: (id, data) => api.put(`/clients/${id}/integrations`, data),
  products: (id, params) => api.get(`/clients/${id}/products`, { params }),
  createProduct: (id, data) => api.post(`/clients/${id}/products`, data),
  bulkUpdateProducts: (id, items) => api.put(`/clients/${id}/products/bulk`, { items }),
  syncProducts: (id) => api.post(`/clients/${id}/products/sync`),
  linkProducts: (id, params) => api.get(`/clients/${id}/link-products`, { params }),
  toggleLink: (productId) => api.put(`/link-products/${productId}`),
  autoLink: (id) => api.post(`/clients/${id}/link-products/auto`),
}

export const characteristicsApi = crud('characteristics')
export const categoriesApi = crud('categories')

export const requestsApi = {
  list: (params) => api.get('/requests', { params }),
  create: (data) => api.post('/requests', data),
  remove: (id) => api.delete(`/requests/${id}`),
  warehouses: () => api.get('/request-warehouses'),
  saveWarehouses: (checked) => api.put('/request-warehouses', { checked }),
  createWarehouse: (data) => api.post('/request-warehouses', data),
}

export const requestTypesApi = {
  ...crud('request-types'),
  saveSettings: (id, data) => api.put(`/request-types/${id}/settings`, data),
  saveFields: (id, fields) => api.put(`/request-types/${id}/fields`, { fields }),
  saveStages: (id, stages) => api.put(`/request-types/${id}/stages`, { stages }),
}

export const documentsApi = {
  ...crud('documents'),
  clients: (params) => api.get('/documents/clients', { params }),
  byClient: (id, params) => api.get(`/clients/${id}/documents`, { params }),
  togglePaid: (id) => api.put(`/documents/${id}/paid`),
}
export const employeesApi = crud('employees')
export const crmApi = crud('crm-orders')
export const deliveriesApi = { ...crud('deliveries'), stats: () => api.get('/deliveries/stats') }
