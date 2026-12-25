import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { Barcode } from '@/components/ui/Barcode'
import { Input } from '@/components/ui/Field'
import { ConfirmDialog, Modal } from '@/components/ui/Modal'
import { DataTable, Pagination } from '@/components/ui/Table'

const columns = [{ key: 'name', title: 'Имя', sortable: true }, { key: 'qty', title: 'Кол-во' }]

describe('DataTable', () => {
  it('загрузка показывает заготовки строк, пустой список — текст', () => {
    const { rerender, container } = render(<DataTable columns={columns} rows={[]} loading />)
    expect(container.querySelectorAll('.skeleton').length).toBeGreaterThan(0)
    rerender(<DataTable columns={columns} rows={[]} />)
    expect(screen.getByText('В таблице отсутствуют данные')).toBeInTheDocument()
  })
  it('строки и сортировка по клику на заголовок', async () => {
    const onSort = vi.fn()
    render(<DataTable columns={columns} rows={[{ id: 1, name: 'Футболка', qty: 5 }]} onSort={onSort} />)
    expect(screen.getByText('Футболка')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Имя' }))
    expect(onSort).toHaveBeenCalledWith('name')
    expect(screen.getByRole('button', { name: 'Кол-во' })).toBeDisabled()
  })
})

describe('Pagination', () => {
  it('переключает страницы', async () => {
    const onChange = vi.fn()
    render(<Pagination page={1} pages={3} onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: '2' }))
    expect(onChange).toHaveBeenCalledWith(2)
  })
})

describe('Modal', () => {
  it('закрывается по Escape и клику по фону, но не по клику внутри', () => {
    const onClose = vi.fn()
    render(<Modal open onClose={onClose} title="Окно"><p>Текст</p></Modal>)
    fireEvent.mouseDown(screen.getByText('Текст'))
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
    fireEvent.mouseDown(screen.getByRole('dialog').parentElement)
    expect(onClose).toHaveBeenCalledTimes(2)
  })
  it('подтверждение удаления вызывает действие', async () => {
    const onConfirm = vi.fn()
    render(<ConfirmDialog open onClose={() => {}} onConfirm={onConfirm} />)
    await userEvent.click(screen.getByRole('button', { name: 'Удалить' }))
    expect(onConfirm).toHaveBeenCalled()
  })
})

describe('Input', () => {
  it('подпись связана с полем, ошибка — с подсказкой', () => {
    render(<><Input label="Без имени" /><Input label="С ошибкой" name="x" error="Неверно" /></>)
    expect(screen.getByLabelText('Без имени')).toBeInTheDocument()
    const bad = screen.getByLabelText('С ошибкой')
    expect(bad).toHaveAttribute('aria-invalid', 'true')
    expect(bad).toHaveAccessibleDescription('Неверно')
  })
})

describe('Barcode и ErrorBoundary', () => {
  it('неподходящее значение не роняет страницу', () => {
    expect(() => render(<Barcode value="abc" format="EAN13" />)).not.toThrow()
  })
  it('ошибка в компоненте показывает сообщение вместо белого экрана', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const Boom = () => { throw new Error('boom') }
    render(<ErrorBoundary><Boom /></ErrorBoundary>)
    expect(screen.getByRole('alert')).toHaveTextContent('Не удалось показать страницу')
    expect(screen.getByRole('button', { name: 'Повторить' })).toBeInTheDocument()
  })
})
