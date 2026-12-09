'use client'
import { useState, useTransition } from 'react'
import { revealKey, type KeyName } from './actions'

// Shows ••••last4. Reveal / Copy fetch the full key from the server on tap.
export default function KeyField({ name, last4 }: { name: KeyName; last4: string }) {
  const [shown, setShown] = useState<string | null>(null)
  const [msg, setMsg] = useState('')
  const [pending, start] = useTransition()
  const get = async () => shown ?? (await revealKey(name))
  return (
    <div className="btnrow" style={{ alignItems: 'center' }}>
      <code style={{ wordBreak: 'break-all' }}>{shown ?? `••••••••${last4}`}</code>
      <button type="button" className="btn ghost" disabled={pending}
        onClick={() => start(async () => {
          if (shown) { setShown(null); return }
          const k = await get(); k ? setShown(k) : setMsg('Sign in again to reveal.')
        })}>{shown ? 'Hide' : 'Reveal'}</button>
      <button type="button" className="btn ghost" disabled={pending}
        onClick={() => start(async () => {
          const k = await get()
          if (!k) { setMsg('Sign in again to copy.'); return }
          await navigator.clipboard.writeText(k); setMsg('Copied ✅')
          setTimeout(() => setMsg(''), 2000)
        })}>Copy</button>
      {msg && <span className="cap">{msg}</span>}
    </div>
  )
}
