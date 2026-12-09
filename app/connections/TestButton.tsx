'use client'
import { useState, useTransition } from 'react'

export default function TestButton({ label, run }: { label: string; run: () => Promise<string> }) {
  const [msg, setMsg] = useState('')
  const [pending, start] = useTransition()
  return (
    <div className="btnrow" style={{ alignItems: 'center' }}>
      <button type="button" className="btn" disabled={pending} onClick={() => start(async () => setMsg(await run()))}>
        {pending ? 'Testing…' : label}
      </button>
      {msg && <span className="cap">{msg}</span>}
    </div>
  )
}
