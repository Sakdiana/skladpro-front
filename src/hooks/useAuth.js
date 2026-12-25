import { useEffect, useState } from 'react'
import { AUTH_EVENT, isAuthed } from '@/lib/auth'

/** true/false — есть ли токен; обновляется при входе, выходе и в других вкладках */
export function useAuthed() {
  const [authed, setAuthed] = useState(isAuthed)
  useEffect(() => {
    const sync = () => setAuthed(isAuthed())
    window.addEventListener(AUTH_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(AUTH_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])
  return authed
}
