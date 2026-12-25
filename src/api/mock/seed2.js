// Демо-данные для разделов: склад, клиенты, центр заявок, уведомления, календарь.
// Все имена, телефоны и реквизиты вымышленные.

const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))
const daysAgo = (d, h = 12, m = 37) => {
  const x = new Date()
  x.setDate(x.getDate() - d)
  x.setHours(h, m, 0, 0)
  return x.toISOString()
}

export const CLIENT_NAMES = ['ИП Ахмедов Бахтовар Бахромович', 'ИП Петрова Анна Сергеевна', 'ООО «Северный ветер»']
const CITIES = ['Абакан', 'Артём (Владивосток)', 'Астрахань', 'Белгород', 'Брянск', 'Владимир', 'Волгоград', 'Воронеж', 'Екатеринбург', 'Казань', 'Коледино', 'Краснодар', 'Подольск', 'Электросталь', 'Новосибирск']

const FORM_FIELDS = [
  'Примерная дата прихода', 'Название марки машины', 'Гос. номер машины', 'Кол. продукта', 'Упаковка продукта',
  'Наклейка ШК', 'Замена упаковки', 'Номер груза', 'Фото веса груза', 'Дата забора', 'Время забора', 'Кол. мест',
  'Вес', 'Доверенность', 'Комментарий', 'Поставка на МП', 'Временной интервал', 'Склад', 'Объем', 'Адрес',
  'Название компании/Имя человека', 'Номер телефона для связи', 'Тип отгрузки', 'Дата выгрузки', 'Номер накладной',
]

const STAGES = ['Указание объема груза', 'Загрузка ШК из МП', 'Указание виды работ логистики объема груза', 'Логистика Озон ВБ (забор или доставка)', 'Забор груза']

const stage = (name, i) => ({
  id: i + 1, name, notify: true, timer: true, assign: true, inherit: false, executor: '', duration: '', unit: 'min', description: '',
})

export function createSeed2() {
  return {
    stock: range(36, (i) => ({
      id: i + 1,
      barcode: String(2038590377750 + (i % 4)),
      article: ['Тефлис-черный', 'Свит-стоник', 'dunk purple', 'Базовая-белая'][i % 4],
      clientId: (i % 3) + 1,
      client: CLIENT_NAMES[i % 3],
      cell: i % 3 === 0 ? String((i % 7) + 1) : '-',
      status: i % 3 === 0 ? 'departure' : 'arrival',
      box: `WH-B-${19 + (i % 6)}`,
      resource: `WH-R-${2185 + (i % 8)}`,
      qty: 50,
      date: daysAgo(i % 20, 9 + (i % 8)),
      nominal: i % 4 === 0,
    })),

    clients: CLIENT_NAMES.map((name, i) => ({
      id: i + 1,
      country: 'Россия', inn: `77${String(5136130176 + i)}`, orgType: i === 2 ? 'ООО' : 'ИП', name,
      email: `client${i + 1}@example.com`, address: 'Москва, Солнечный бульвар, 1',
      phone: `7999919087${i + 4}`,
      director: { firstName: ['Бахтовар', 'Анна', 'Игорь'][i], lastName: ['Ахмедов', 'Петрова', 'Соколов'][i], middleName: ['Бахромович', 'Сергеевна', 'Олегович'][i] },
      schemes: i === 1 ? ['FBS'] : ['FBS', 'FBO'],
      markup: '', companyId: 1, storageService: '', hasBank: true,
      bankName: 'АО «Демо Банк»', bankLocation: 'Россия', bik: '044500000', ogrnip: '300000000000001',
      account: `4080281000000000000${i}`, corrAccount: '30101810000000000001',
      wb: i !== 2, ozon: i === 1,
      partners: [],
      integrations: {
        wbKey: '', ozonClientId: '', ozonKey: '', uzumSellerId: '', uzumDoc: null,
        telegramGroups: [], fargoLogin: '', fargoPassword: '', tildaName: '', tildaProduct: '', tildaUrls: [],
      },
      telegram: i !== 1,
    })),

    clientProducts: range(30, (i) => ({
      id: i + 1,
      clientId: (i % 3) + 1,
      name: ['Свитшот', 'Худи', 'Кроссовки', 'Футболка'][i % 4],
      article: ['Свит-стоник', 'Худи-oversize', 'dunk purple', 'Базовая-белая'][i % 4],
      category: ['Свитшоты', 'Худи', 'Кроссовки', 'Футболки'][i % 4],
      color: ['черный', 'серый', 'фиолетовый', 'белый'][i % 4],
      barcode: String(2037516749343 + i),
      marketplace: i % 5 === 4 ? 'Ozon' : 'Wildberries',
      size: ['XL', 'L', '42', 'M'][i % 4],
      qty: 50,
      status: i % 9 === 8 ? 'archived' : 'active',
      price: 12000, discountPrice: 12000, fbsPrice: 12000, fbsCost: 12000,
      weight: '', width: '', length: '', height: '',
      characteristics: [], images: [],
    })),

    linkProducts: range(24, (i) => ({
      id: i + 1,
      clientId: (i % 3) + 1,
      kind: i % 2 ? 'shoe' : 'cloth',
      barcode: String(2037862623342 + i),
      article: i % 2 ? 'dunk purple' : 'Свит-стоник',
      marketplace: i % 4 === 3 ? 'Ozon' : 'Wildberries',
      linked: i % 5 === 0,
    })),

    characteristics: ['Элемент диагностики', 'Разъемы', 'ИКПУ', 'Версия смартфона', 'Мощность вспышки, Дж', 'Подакцизные товары', 'Особенности штекера/кабеля', 'Наличие микрофона', 'Вид микрофона гарнитуры', 'Опции управления', 'Состав', 'Страна производства']
      .map((name, i) => ({ id: i + 1, name })),
    categories: ['Свитшоты', 'Худи', 'Кроссовки', 'Футболки', 'Аксессуары'].map((name, i) => ({ id: i + 1, name })),

    messages: range(4, (i) => ({ id: i + 1, author: 'Администратор', date: daysAgo(i * 3, 16, 13), text: `Этикетки продуктов клиента ${CLIENT_NAMES[0]} отправлены` })),

    notifications: range(8, (i) => ({
      id: i + 1, title: 'Оповещение системы', date: daysAgo(i, 20, 21),
      text: `Этикетки продуктов клиента ${CLIENT_NAMES[i % 3]} были успешно сгенерированы`,
      read: i > 4,
    })),


    events: [
      { id: 1, date: daysAgo(-3, 10, 0).slice(0, 10), title: 'Фаррух Ниязов', subtitle: 'Водитель' },
      { id: 2, date: daysAgo(-1, 14, 0).slice(0, 10), title: 'Азизбек Умаров', subtitle: 'Сотрудник' },
      { id: 3, date: daysAgo(6, 9, 0).slice(0, 10), title: 'Ольга Смирнова', subtitle: 'Приёмка' },
    ],

    requests: range(14, (i) => ({
      id: i + 1,
      number: `WH-R-${2995 + i}`,
      date: daysAgo(i, 11),
      clientId: (i % 3) + 1,
      entity: CLIENT_NAMES[i % 3],
      typeId: (i % 4) + 1,
      stage: ['Разгрузка', 'Приемка', 'Маркировка', 'Отгрузка'][i % 4],
      time: '00:00',
      executor: ['Фаррух Ниязов', 'Азизбек Умаров', 'Ольга Смирнова'][i % 3],
      status: i % 6 === 5 ? 'archived' : 'active',
    })),


    employees: [
      ['Фаррух', 'Ниязов', 'Водитель', 'Логистика'], ['Азизбек', 'Умаров', 'Сотрудник', 'Тех. персонал'],
      ['Ольга', 'Смирнова', 'Менеджер', 'Офис'], ['Руслан', 'Алиев', 'Кладовщик', 'Склад'], ['Ирина', 'Котова', 'Администратор', 'Офис'],
    ].map(([firstName, lastName, role, department], i) => ({
      id: i + 1, firstName, lastName, name: `${firstName} ${lastName}`, phone: `7999555${String(1000 + i)}`, email: `staff${i + 1}@example.com`, role, department, active: i !== 3,
    })),

    documents: range(18, (i) => ({
      id: i + 1,
      clientId: (i % 3) + 1,
      type: ['Счёт', 'Акт', 'Накладная', 'Договор'][i % 4],
      number: String(100 + i),
      date: daysAgo(i * 2).slice(0, 10),
      amount: [12500, 7000, 3200, 0][i % 4] + i * 150,
      status: i % 4 === 0 ? (i % 8 === 0 ? 'paid' : 'unpaid') : 'done',
    })),

    crmOrders: range(16, (i) => ({
      id: 1520 + i,
      customer: ['Фаррух Ниязов', 'Анна Петрова', 'Игорь Соколов', 'Мария Орлова'][i % 4],
      phone: `7999444${String(2000 + i)}`,
      receiver: ['Фаррух Ниязов', 'Ольга Смирнова'][i % 2],
      status: ['new', 'work', 'done', 'canceled'][i % 4],
      products: ['Все', 'Свитшот ×2', 'Кроссовки', 'Худи, Футболка'][i % 4],
      amount: 3500 + i * 420,
      date: daysAgo(i, 10 + (i % 6)),
      comment: '',
    })),

    deliveries: range(15, (i) => ({
      id: i + 1,
      number: `DBS-${4100 + i}`,
      clientId: (i % 3) + 1,
      client: CLIENT_NAMES[i % 3],
      address: ['Москва, ул. Тверская, 7', 'Химки, Ленинградское ш., 1', 'Москва, Профсоюзная, 56', 'Мытищи, ул. Мира, 12'][i % 4],
      recipient: ['Анна К.', 'Дмитрий Л.', 'Светлана М.'][i % 3],
      phone: `7999333${String(3000 + i)}`,
      courier: ['Фаррух Ниязов', 'Азизбек Умаров'][i % 2],
      date: daysAgo(i - 3).slice(0, 10),
      status: ['new', 'transit', 'delivered'][i % 3],
      cost: 450 + (i % 4) * 100,
    })),

    requestWarehouses: [
      ...CITIES.map((name, i) => ({ id: i + 1, name, marketplace: 'wb', checked: i % 3 === 1 || i % 5 === 4 })),
      ...CITIES.slice(0, 10).map((name, i) => ({ id: 100 + i, name, marketplace: 'ozon', checked: i % 3 === 1 })),
      { id: 999, name: 'Транспортная компания', marketplace: 'tk', checked: false },
    ],

    requestTypes: ['1. Забор груза', '2.1 Приемка без согласования маркировки (Этикетки будут наклеены из карточки товара)', '3. Доставка на склад МП', '4. Возврат с МП'].map((name, i) => ({
      id: i + 1,
      name,
      settings: { next: '', countStock: false, hideFromClient: i === 2 },
      fields: FORM_FIELDS.map((label, j) => ({
        key: `f${j}`, label, enabled: [9, 15, 22].includes(j), required: false, filter: [0, 9].includes(j), crossDock: j === 15, marketplaces: j === 16 ? ['Ozon'] : [],
      })),
      stages: STAGES.map(stage),
    })),
  }
}

export const STAGE_OPTIONS = [...STAGES, 'Разгрузка', 'Приемка', 'Маркировка', 'Упаковка', 'Отгрузка']
export const EMPLOYEES = ['Фаррух Ниязов', 'Азизбек Умаров', 'Ольга Смирнова', 'Руслан Алиев']
