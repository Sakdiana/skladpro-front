import { Component } from 'react'

/** Ошибка в одной странице не должна ронять весь сайт: показываем сообщение и кнопку «Повторить» */
export class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Ошибка на странице:', error, info?.componentStack)
  }

  componentDidUpdate(prev) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null })
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div role="alert" className="flex flex-col items-center gap-3 rounded-xl bg-white px-4 py-12 text-center">
        <h1 className="text-lg font-bold">Не удалось показать страницу</h1>
        <p className="max-w-md text-[14px] text-muted">Произошла ошибка. Попробуйте обновить страницу. Если ошибка повторяется, сообщите администратору.</p>
        <button type="button" onClick={() => this.setState({ error: null })} className="h-10 rounded-lg bg-primary px-5 text-[14px] font-semibold text-white hover:bg-primary-dark">
          Повторить
        </button>
      </div>
    )
  }
}
