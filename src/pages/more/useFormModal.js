import { useState } from 'react'

/** Состояние модалки «создать/редактировать»: открытие, поля, ошибки */
export function useFormModal(empty) {
  const [row, setRow] = useState(null)
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState({})
  const open = (r) => { setRow(r || {}); setForm(r ? { ...empty, ...r } : empty); setErrors({}) }
  const close = () => setRow(null)
  const field = (k) => ({ name: k, value: form[k] ?? '', error: errors[k], onChange: (e) => setForm((f) => ({ ...f, [k]: e.target.value })) })
  const check = (rules) => {
    const e = {}
    for (const [k, test] of Object.entries(rules)) {
      const msg = test(form[k] ?? '', form)
      if (msg) e[k] = msg
    }
    setErrors(e)
    return !Object.keys(e).length
  }
  return { row, isEdit: !!row?.id, isOpen: !!row, form, setForm, errors, setErrors, open, close, field, check }
}

export const req = (msg = 'Обязательное поле') => (v) => (String(v).trim() ? '' : msg)
