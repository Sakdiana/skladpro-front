import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'
import { resetMockDb } from '@/api/mock/adapter'

// API браузера, которых нет в jsdom
Element.prototype.scrollIntoView = vi.fn()
window.scrollTo = vi.fn()
if (!window.matchMedia) {
  window.matchMedia = (q) => ({ matches: false, media: q, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false })
}
if (!window.ResizeObserver) {
  window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }
}
window.print = vi.fn()

beforeEach(() => {
  localStorage.clear()
  resetMockDb()
})

afterEach(() => {
  cleanup()
})

// jsdom не умеет canvas: штрихкодам нужен только measureText
HTMLCanvasElement.prototype.getContext = function getContext() {
  return { font: '', measureText: (t) => ({ width: String(t).length * 6 }), fillRect() {}, clearRect() {}, fillText() {}, save() {}, restore() {}, scale() {} }
}
