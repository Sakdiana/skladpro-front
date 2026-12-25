import { Barcode as BarcodeIcon, Camera, Plus, Trash2, Upload, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { categoriesApi, characteristicsApi, clientsApi } from '@/api'
import { keys, useApiMutation, useLookup } from '@/hooks/queries'
import { Button, IconButton } from '@/components/ui/Button'
import { Input, Label, Select } from '@/components/ui/Field'
import { BackButton, Card, PageHeader } from '@/components/ui/Page'
import { useToast } from '@/components/ui/Toast'
import { fileToDataUrl } from '@/lib/utils'

const emptySize = () => ({ size: '', barcode: '', price: '', weight: '', width: '', length: '', height: '', discountPrice: '' })
const genEan = () => {
  const d = Array.from({ length: 12 }, (_, i) => (i === 0 ? 2 : Math.floor(Math.random() * 10)))
  const sum = d.reduce((s, x, i) => s + x * (i % 2 ? 3 : 1), 0)
  return d.join('') + ((10 - (sum % 10)) % 10)
}

export default function ProductForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const fileRef = useRef(null)
  const { data: categories } = useLookup('categories', () => categoriesApi.list({ limit: 100 }))
  const { data: chars } = useLookup('characteristics', () => characteristicsApi.list({ limit: 100 }))
  const [form, setForm] = useState({ name: '', article: '', category: '', characteristics: [], images: [] })
  const [sizes, setSizes] = useState([emptySize()])
  const [errors, setErrors] = useState({})

  const save = useApiMutation((data) => clientsApi.createProduct(id, data), {
    invalidate: [keys.clientProducts],
    success: (d) => `Создано позиций: ${d.created}`,
    onSuccess: () => navigate(`/clients/${id}/products`),
  })

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const setSize = (i, k) => (e) => setSizes((l) => l.map((s, j) => (j === i ? { ...s, [k]: e.target.value } : s)))

  const addImages = async (e) => {
    const files = [...(e.target.files || [])].filter((f) => f.type.startsWith('image/') && f.size < 3 * 1024 * 1024)
    e.target.value = ''
    if (!files.length) return toast.error('Нужны изображения до 3 МБ')
    const urls = await Promise.all(files.map(fileToDataUrl))
    setForm((f) => ({ ...f, images: [...f.images, ...urls].slice(0, 10) }))
  }

  const submit = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Введите название'
    if (!form.article.trim()) e.article = 'Введите артикул'
    if (!form.category) e.category = 'Выберите категорию'
    sizes.forEach((s, i) => { if (s.barcode && !/^\d{8,14}$/.test(s.barcode)) e[`barcode${i}`] = '8–14 цифр' })
    setErrors(e)
    if (!Object.keys(e).length) save.mutate({ ...form, sizes })
  }

  const charOptions = (chars?.items || []).filter((c) => !form.characteristics.includes(c.name))

  return (
    <>
      <PageHeader title="Добавить продукт">
        <BackButton to={`/clients/${id}/products`} />
        <Button onClick={() => navigate('/clients/characteristics')}>Характеристики</Button>
        <Button variant="green" onClick={() => navigate('/clients/categories')}>Категории</Button>
      </PageHeader>
      <Card>
        <div className="grid gap-3 md:grid-cols-3">
          <Input label="Название" required value={form.name} onChange={set('name')} error={errors.name} />
          <Input label="Артикул" required value={form.article} onChange={set('article')} error={errors.article} />
          <Select label="Категория" required placeholder="Выбрать" value={form.category} onChange={set('category')} error={errors.category} options={(categories?.items || []).map((c) => c.name)} />
        </div>

        <div className="mb-3 mt-5 flex items-center justify-between">
          <h3 className="text-[17px] font-bold">Размеры продукта</h3>
          <button type="button" onClick={() => setSizes((l) => [...l, emptySize()])} className="flex items-center gap-1 text-xs font-semibold text-primary"><Plus className="h-4 w-4" /> Добавить размер</button>
        </div>
        <div className="space-y-4">
          {sizes.map((s, i) => (
            <div key={i} className="relative grid gap-3 md:grid-cols-3">
              <Input label="Размер" value={s.size} onChange={setSize(i, 'size')} />
              <Input
                label="Баркод" inputMode="numeric" value={s.barcode} onChange={setSize(i, 'barcode')} error={errors[`barcode${i}`]}
                right={<button type="button" title="Сгенерировать баркод" onClick={() => setSizes((l) => l.map((x, j) => (j === i ? { ...x, barcode: genEan() } : x)))} className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-white"><BarcodeIcon className="h-4 w-4" /></button>}
              />
              <Input label="Цена продукта" inputMode="decimal" value={s.price} onChange={setSize(i, 'price')} />
              <Input label="Вес" inputMode="decimal" value={s.weight} onChange={setSize(i, 'weight')} />
              <div>
                <Label>Ширина x Длина x Высота</Label>
                <div className="flex items-center gap-2">
                  {['width', 'length', 'height'].map((k, j) => (
                    <span key={k} className="contents">
                      {j > 0 && <span className="text-xs">x</span>}
                      <Input className="flex-1" inputMode="decimal" value={s[k]} onChange={setSize(i, k)} aria-label={k} />
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex items-end gap-2">
                <Input className="flex-1" label="Цена со скидкой" inputMode="decimal" value={s.discountPrice} onChange={setSize(i, 'discountPrice')} />
                {sizes.length > 1 && <IconButton tone="danger" title="Удалить размер" className="mb-1" onClick={() => setSizes((l) => l.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></IconButton>}
              </div>
              {i < sizes.length - 1 && <hr className="border-line md:col-span-3" />}
            </div>
          ))}
        </div>

        <h3 className="mb-3 mt-5 text-[17px] font-bold">Характеристики продукта</h3>
        <Select placeholder="Выбрать" value="" onChange={(e) => e.target.value && setForm((f) => ({ ...f, characteristics: [...f.characteristics, e.target.value] }))} options={charOptions.map((c) => c.name)} />
        {form.characteristics.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {form.characteristics.map((c) => (
              <span key={c} className="flex items-center gap-1 rounded-md bg-primary-soft px-2 py-1 text-[13px] font-semibold text-primary">
                {c}<button onClick={() => setForm((f) => ({ ...f, characteristics: f.characteristics.filter((x) => x !== c) }))} aria-label="Убрать"><X className="h-3 w-3" /></button>
              </span>
            ))}
          </div>
        )}

        <button type="button" onClick={() => fileRef.current?.click()} className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary-soft text-xs text-primary">
          <Upload className="h-4 w-4" /> Изображения
        </button>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={addImages} />
        <div className="mt-3 flex flex-wrap gap-3">
          {form.images.map((src, i) => (
            <div key={i} className="relative">
              <img src={src} alt="" className="h-14 w-14 rounded-xl object-cover" />
              <button onClick={() => setForm((f) => ({ ...f, images: f.images.filter((_, j) => j !== i) }))} className="absolute -right-2 -top-2 text-danger" aria-label="Удалить"><X className="h-4 w-4" /></button>
            </div>
          ))}
          <button type="button" onClick={() => fileRef.current?.click()} className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary-soft text-primary" aria-label="Добавить фото"><Camera className="h-5 w-5" /></button>
        </div>

        <div className="mt-5 flex gap-2.5">
          <Button variant="soft" className="min-w-[88px]" onClick={() => navigate(`/clients/${id}/products`)}>Отменить</Button>
          <Button className="min-w-[94px]" loading={save.isPending} onClick={submit}>Сохранить</Button>
        </div>
      </Card>
    </>
  )
}
